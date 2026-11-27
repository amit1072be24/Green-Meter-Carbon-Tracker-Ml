import { Router, Response } from 'express'
import mongoose from 'mongoose'
import { z } from 'zod'
import { protect, adminOnly, signToken, type AuthRequest } from '../middleware/auth'
import { User } from '../models'
import { CarbonLog, Goal, Badge, UserBadge, Friendship, Challenge, Tip, EngagementEvent, ChurnScore, RouteTrip } from '../models'
import { calculateCarbon, calcRouteEmission, computeEcoScore, computeChurnRisk } from '../services/carbon'
import { dispatchAI } from '../services/gemini'
import { mlService } from '../services/mlService'

// ── Helpers ───────────────────────────────────────────────────
const oid = (id: string) => new mongoose.Types.ObjectId(id)

async function logEvent(userId: string, eventType: string, metadata?: Record<string, unknown>) {
  await EngagementEvent.create({ userId, eventType, metadata })
}

async function awardXP(userId: string, amount: number) {
  await User.findByIdAndUpdate(userId, [{ $set: { xp: { $add: ['$xp', amount] }, level: { $add: [1, { $floor: { $sqrt: { $divide: [{ $add: ['$xp', amount] }, 100] } } }] } } }])
}

async function updateStreak(userId: string) {
  const user = await User.findById(userId)
  if (!user) return
  const today = new Date(); today.setHours(0,0,0,0)
  const last  = user.lastActiveDate ? new Date(user.lastActiveDate) : null
  if (last) {
    last.setHours(0,0,0,0)
    const diff = (today.getTime() - last.getTime()) / 86400000
    if      (diff === 1)    { user.currentStreak += 1; user.longestStreak = Math.max(user.longestStreak, user.currentStreak) }
    else if (diff > 2)      { user.currentStreak = 1 }
  } else { user.currentStreak = 1 }
  user.lastActiveDate = today
  await user.save()
}

async function awardBadge(userId: string, code: string) {
  const badge = await Badge.findOne({ code })
  if (!badge) return
  const already = await UserBadge.findOne({ userId, badgeId: badge._id })
  if (already) return
  await UserBadge.create({ userId, badgeId: badge._id })
  await awardXP(userId, badge.xpReward)
  await logEvent(userId, 'badge_earned', { code })
}

// ── AUTH ──────────────────────────────────────────────────────
export const authRouter = Router()

authRouter.post('/register', async (req, res) => {
  try {
    const body = z.object({ email:z.string().email(), password:z.string().min(8), username:z.string().min(3).max(30).regex(/^[a-z0-9_]+$/), displayName:z.string().min(1).max(50), country:z.string().optional() }).parse(req.body)
    const exists = await User.findOne({ $or:[{email:body.email},{username:body.username}] })
    if (exists) return res.status(400).json({ success:false, message: exists.email===body.email?'Email already registered':'Username taken' })
    const user = await User.create(body)
    await logEvent(user._id.toString(), 'login', { source:'signup' })
    const token = signToken(user._id.toString())
    return res.status(201).json({ success:true, token, user:sanitize(user) })
  } catch(e) {
    if (e instanceof z.ZodError) return res.status(400).json({ success:false, errors:e.errors })
    return res.status(500).json({ success:false, message:'Server error' })
  }
})

authRouter.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    const user = await User.findOne({ email }).select('+password')
    if (!user || !(await user.comparePassword(password))) return res.status(401).json({ success:false, message:'Invalid credentials' })
    await updateStreak(user._id.toString())
    await logEvent(user._id.toString(), 'login')
    const fresh = await User.findById(user._id)
    return res.json({ success:true, token:signToken(user._id.toString()), user:sanitize(fresh!) })
  } catch { return res.status(500).json({ success:false, message:'Server error' }) }
})

authRouter.get('/me', protect, async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.userId)
  return user ? res.json({ success:true, user:sanitize(user) }) : res.status(404).json({ success:false })
})

const sanitize = (u: InstanceType<typeof User>) => ({ _id:u._id, username:u.username, displayName:u.displayName, email:u.email, country:u.country, role:u.role, level:u.level, xp:u.xp, ecoScore:u.ecoScore, currentStreak:u.currentStreak, longestStreak:u.longestStreak, createdAt:u.createdAt })

// ── CARBON ────────────────────────────────────────────────────
export const carbonRouter = Router()
carbonRouter.use(protect)

carbonRouter.get('/', async (req: AuthRequest, res: Response) => {
  const limit = Math.min(parseInt(req.query.limit as string)||30, 100)
  const logs = await CarbonLog.find({ userId:req.userId }).sort({ createdAt:-1 }).limit(limit)
  return res.json({ success:true, data:logs })
})

carbonRouter.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const calc = calculateCarbon(req.body)
    const log  = await CarbonLog.create({ userId:req.userId, ...calc })
    await awardXP(req.userId!, 50)
    await updateStreak(req.userId!)
    await logEvent(req.userId!, 'calc_completed', { totalKg:calc.totalKg })

    // Recompute eco score
    const uid = oid(req.userId!)
    const thirtyAgo = new Date(Date.now()-30*86400000), sixtyAgo = new Date(Date.now()-60*86400000)
    const [cur, prev] = await Promise.all([
      CarbonLog.aggregate([{ $match:{ userId:uid, createdAt:{$gte:thirtyAgo} } }, { $group:{ _id:null, total:{$sum:'$totalKg'} } }]),
      CarbonLog.aggregate([{ $match:{ userId:uid, createdAt:{$gte:sixtyAgo,$lt:thirtyAgo} } }, { $group:{ _id:null, total:{$sum:'$totalKg'} } }]),
    ])
    const user = await User.findById(req.userId)
    if (user) await User.findByIdAndUpdate(req.userId, { ecoScore: computeEcoScore(cur[0]?.total??0, prev[0]?.total??0, user.currentStreak) })

    // Badge checks
    const count = await CarbonLog.countDocuments({ userId:req.userId })
    if (count === 1)  await awardBadge(req.userId!, 'first_calc')
    if (count === 10) await awardBadge(req.userId!, 'calc_10')
    const weekAgo = new Date(Date.now()-7*86400000)
    const weekTotal = (await CarbonLog.aggregate([{ $match:{ userId:uid, createdAt:{$gte:weekAgo} } }, { $group:{ _id:null, total:{$sum:'$totalKg'} } }]))[0]?.total ?? 0
    if (weekTotal < 5) await awardBadge(req.userId!, 'carbon_neutral_week')

    return res.status(201).json({ success:true, data:log })
  } catch(e) { return res.status(500).json({ success:false, message:String(e) }) }
})

carbonRouter.get('/weekly', async (req: AuthRequest, res: Response) => {
  const weeks = parseInt(req.query.weeks as string)||16
  const data = await CarbonLog.aggregate([
    { $match:{ userId:oid(req.userId!), createdAt:{ $gte:new Date(Date.now()-weeks*7*86400000) } } },
    { $group:{ _id:{ $dateToString:{ format:'%Y-%U', date:'$createdAt' } }, weekStart:{ $min:'$createdAt' }, totalKg:{ $sum:'$totalKg' }, transportKg:{ $sum:'$transportKg' }, energyKg:{ $sum:'$energyKg' }, dietKg:{ $sum:'$dietKg' }, shoppingKg:{ $sum:'$shoppingKg' }, wasteKg:{ $sum:'$wasteKg' } } },
    { $sort:{ weekStart:1 } },
  ])
  return res.json({ success:true, data })
})

carbonRouter.get('/predict', async (req: AuthRequest, res: Response) => {
  const days = parseInt(req.query.days as string)||90
  const weeks = await CarbonLog.aggregate([
    { $match:{ userId:oid(req.userId!) } },
    { $group:{ _id:{ $dateToString:{ format:'%Y-%U', date:'$createdAt' } }, weekStart:{ $min:'$createdAt' }, totalKg:{ $sum:'$totalKg' } } },
    { $sort:{ weekStart:1 } },
  ])
  if (weeks.length < 2) return res.json({ success:true, data:[] })
  const history = weeks.map((w: { totalKg: number }) => w.totalKg)
  const user = await User.findById(req.userId)
  const forecast = await mlService.forecast(history, Math.ceil(days/7), user?.currentStreak??0, user?.level??1)
  if (forecast) return res.json({ success:true, data:forecast })
  // Fallback: simple linear regression
  const pts = weeks.map((w: { weekStart: string; totalKg: number }, i: number) => ({ x:i, y:w.totalKg }))
  const n=pts.length, sx=pts.reduce((s: number,p: {x:number})=>s+p.x,0), sy=pts.reduce((s: number,p: {y:number})=>s+p.y,0), sxy=pts.reduce((s: number,p: {x:number;y:number})=>s+p.x*p.y,0), sxx=pts.reduce((s: number,p: {x:number})=>s+p.x*p.x,0)
  const slope=(n*sxy-sx*sy)/(n*sxx-sx*sx), intercept=(sy-slope*sx)/n
  const fallback=[]; for(let d=7;d<=days;d+=7) { const w=n+Math.ceil(d/7); const pred=Math.max(0,intercept+slope*w); fallback.push({ forecastDate:new Date(Date.now()+d*86400000), predictedKg:Math.round(pred*100)/100, lowerBound:Math.round(pred*0.85*100)/100, upperBound:Math.round(pred*1.15*100)/100 }) }
  return res.json({ success:true, data:fallback })
})

// ── GOALS ─────────────────────────────────────────────────────
export const goalsRouter = Router()
goalsRouter.use(protect)

goalsRouter.get('/', async (req: AuthRequest, res: Response) => {
  const goals = await Goal.find({ userId:req.userId }).sort({ createdAt:-1 })
  return res.json({ success:true, data:goals })
})
goalsRouter.post('/', async (req: AuthRequest, res: Response) => {
  const goal = await Goal.create({ ...req.body, userId:req.userId })
  await awardXP(req.userId!, 25); await logEvent(req.userId!, 'goal_created')
  const count = await Goal.countDocuments({ userId:req.userId })
  if (count === 1) await awardBadge(req.userId!, 'goal_first')
  return res.status(201).json({ success:true, data:goal })
})
goalsRouter.patch('/:id', async (req: AuthRequest, res: Response) => {
  const goal = await Goal.findOneAndUpdate({ _id:req.params.id, userId:req.userId }, req.body, { new:true })
  if (!goal) return res.status(404).json({ success:false })
  if (req.body.status === 'completed') { await awardXP(req.userId!, 300); await awardBadge(req.userId!, 'goal_complete') }
  return res.json({ success:true, data:goal })
})
goalsRouter.delete('/:id', async (req: AuthRequest, res: Response) => {
  await Goal.findOneAndDelete({ _id:req.params.id, userId:req.userId })
  return res.json({ success:true })
})

// ── BADGES ────────────────────────────────────────────────────
export const badgesRouter = Router()
badgesRouter.use(protect)
badgesRouter.get('/',     async (_req, res: Response) => res.json({ success:true, data:await Badge.find() }))
badgesRouter.get('/mine', async (req: AuthRequest, res: Response) => res.json({ success:true, data:await UserBadge.find({ userId:req.userId }).populate('badgeId').sort({ earnedAt:-1 }) }))

// ── LEADERBOARD ───────────────────────────────────────────────
export const leaderboardRouter = Router()
leaderboardRouter.use(protect)
leaderboardRouter.get('/global', async (_req, res: Response) => {
  const users = await User.find({}, 'username displayName country level xp ecoScore currentStreak').sort({ ecoScore:-1 }).limit(50)
  return res.json({ success:true, data:users.map((u: InstanceType<typeof User>, i: number)=>({ ...u.toObject(), globalRank:i+1 })) })
})
leaderboardRouter.get('/friends', async (req: AuthRequest, res: Response) => {
  const fs = await Friendship.find({ $or:[{userId:req.userId},{friendId:req.userId}], status:'accepted' })
  const ids = fs.map(f => f.userId.toString()===req.userId ? f.friendId : f.userId)
  ids.push(req.userId as never)
  const users = await User.find({ _id:{$in:ids} }, 'username displayName country level xp ecoScore currentStreak').sort({ ecoScore:-1 })
  return res.json({ success:true, data:users.map((u: InstanceType<typeof User>, i: number)=>({ ...u.toObject(), rank:i+1 })) })
})

// ── TIPS ──────────────────────────────────────────────────────
export const tipsRouter = Router()
tipsRouter.use(protect)
tipsRouter.get('/', async (req: AuthRequest, res: Response) => {
  const filter: Record<string,unknown> = { $or:[{userId:null},{userId:req.userId}] }
  if (req.query.category) filter.category = req.query.category
  return res.json({ success:true, data:await Tip.find(filter).sort({ createdAt:-1 }).limit(40) })
})
tipsRouter.patch('/:id/save', async (req: AuthRequest, res: Response) => {
  const tip = await Tip.findOneAndUpdate({ _id:req.params.id }, { isSaved:true }, { new:true })
  await logEvent(req.userId!, 'tip_saved', { tipId:req.params.id })
  return res.json({ success:true, data:tip })
})
tipsRouter.patch('/:id/like', async (req: AuthRequest, res: Response) => {
  return res.json({ success:true, data:await Tip.findOneAndUpdate({ _id:req.params.id }, { isLiked:true }, { new:true }) })
})

// ── CHALLENGES ────────────────────────────────────────────────
export const challengesRouter = Router()
challengesRouter.use(protect)
challengesRouter.get('/current', async (_req, res: Response) => {
  const c = await Challenge.findOne({ weekStart:{ $lte:new Date() } }).sort({ weekStart:-1 })
  return res.json({ success:true, data:c })
})

// ── FRIENDS ───────────────────────────────────────────────────
export const friendsRouter = Router()
friendsRouter.use(protect)
friendsRouter.get('/', async (req: AuthRequest, res: Response) => res.json({ success:true, data:await Friendship.find({ $or:[{userId:req.userId},{friendId:req.userId}], status:'accepted' }).populate('userId friendId','username displayName ecoScore currentStreak level') }))
friendsRouter.post('/add', async (req: AuthRequest, res: Response) => {
  const target = await User.findOne({ username:req.body.username })
  if (!target) return res.status(404).json({ success:false, message:'User not found' })
  if (target._id.toString()===req.userId) return res.status(400).json({ success:false, message:'Cannot add yourself' })
  const existing = await Friendship.findOne({ $or:[{userId:req.userId,friendId:target._id},{userId:target._id,friendId:req.userId}] })
  if (existing) return res.status(400).json({ success:false, message:'Already friends' })
  const f = await Friendship.create({ userId:req.userId, friendId:target._id, status:'accepted' })
  await awardXP(req.userId!, 30); await logEvent(req.userId!, 'friend_added')
  const count = await Friendship.countDocuments({ $or:[{userId:req.userId},{friendId:req.userId}], status:'accepted' })
  if (count === 1) await awardBadge(req.userId!, 'first_friend')
  return res.status(201).json({ success:true, data:f })
})

// ── ROUTE TRIPS ───────────────────────────────────────────────
export const routeTripsRouter = Router()
routeTripsRouter.use(protect)
routeTripsRouter.get('/', async (req: AuthRequest, res: Response) => res.json({ success:true, data:await RouteTrip.find({ userId:req.userId }).sort({ createdAt:-1 }).limit(20) }))
routeTripsRouter.post('/', async (req: AuthRequest, res: Response) => {
  const { origin, destination, distanceKm, mode, originLat, originLng, destinationLat, destinationLng } = req.body
  const kgCo2e = calcRouteEmission(distanceKm, mode)
  const savedKg = calcRouteEmission(distanceKm,'car') - kgCo2e
  const trip = await RouteTrip.create({ userId:req.userId, origin, destination, distanceKm, mode, kgCo2e, savedKg, originLat, originLng, destinationLat, destinationLng })
  await logEvent(req.userId!, 'route_compared', { mode, savedKg })
  await awardXP(req.userId!, 10)
  if (mode==='bike') { const bc=await RouteTrip.countDocuments({ userId:req.userId, mode:'bike' }); if(bc>=10) await awardBadge(req.userId!,'bike_commuter') }
  return res.status(201).json({ success:true, data:trip })
})

// ── AI (Gemini) ───────────────────────────────────────────────
export const aiRouter = Router()
aiRouter.use(protect)
aiRouter.post('/analyze', async (req: AuthRequest, res: Response) => {
  try {
    const result = await dispatchAI(req.body.type, req.body)
    return res.json({ success:true, data:result })
  } catch(e) { return res.status(500).json({ success:false, message:String(e) }) }
})

// ── ML ROUTES ─────────────────────────────────────────────────
export const mlRouter = Router()
mlRouter.use(protect)

mlRouter.get('/health', async (_req, res: Response) => res.json({ success:true, ml_ready:await mlService.health() }))

mlRouter.get('/predict/next-week', async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.userId)
  const weeks = await CarbonLog.aggregate([{ $match:{ userId:oid(req.userId!) } }, { $group:{ _id:{ $dateToString:{ format:'%Y-%U', date:'$createdAt' } }, totalKg:{ $sum:'$totalKg' } } }, { $sort:{ _id:-1 } }, { $limit:8 }])
  if (weeks.length < 2) return res.json({ success:true, data:null })
  const data = await mlService.predictNextWeek(weeks.map((w: { totalKg: number })=>w.totalKg).reverse(), user?.currentStreak??0, user?.level??1)
  return res.json({ success:true, data })
})

mlRouter.get('/predict/forecast', async (req: AuthRequest, res: Response) => {
  const weeks = parseInt(req.query.weeks as string)||13
  const user = await User.findById(req.userId)
  const history = await CarbonLog.aggregate([{ $match:{ userId:oid(req.userId!) } }, { $group:{ _id:{ $dateToString:{ format:'%Y-%U', date:'$createdAt' } }, totalKg:{ $sum:'$totalKg' } } }, { $sort:{ _id:-1 } }, { $limit:8 }])
  if (history.length < 2) return res.json({ success:true, data:[] })
  const data = await mlService.forecast(history.map((w: { totalKg: number })=>w.totalKg).reverse(), weeks, user?.currentStreak??0, user?.level??1)
  return res.json({ success:true, data:data??[] })
})

mlRouter.get('/predict/churn', async (req: AuthRequest, res: Response) => {
  const thirtyAgo = new Date(Date.now()-30*86400000)
  const [loginDays, calcCount, lastEvent, abandoned, streakBreaks, tipsSaved, badges, friends] = await Promise.all([
    EngagementEvent.distinct('createdAt',{ userId:req.userId, eventType:'login', createdAt:{ $gte:thirtyAgo } }),
    CarbonLog.countDocuments({ userId:req.userId, createdAt:{ $gte:thirtyAgo } }),
    EngagementEvent.findOne({ userId:req.userId }).sort({ createdAt:-1 }),
    Goal.countDocuments({ userId:req.userId, status:'failed' }),
    EngagementEvent.countDocuments({ userId:req.userId, eventType:'streak_broken', createdAt:{ $gte:thirtyAgo } }),
    EngagementEvent.countDocuments({ userId:req.userId, eventType:'tip_saved', createdAt:{ $gte:thirtyAgo } }),
    UserBadge.countDocuments({ userId:req.userId }),
    Friendship.countDocuments({ $or:[{userId:req.userId},{friendId:req.userId}], status:'accepted' }),
  ])
  const uniqueLoginDays = new Set(loginDays.map((d: Date) => new Date(d).toDateString())).size
  const daysSince = lastEvent ? Math.floor((Date.now()-new Date(lastEvent.createdAt).getTime())/86400000) : 999
  const ml = await mlService.predictChurn({ loginDays:uniqueLoginDays, calcCount, daysSince, streakBreaks, abandonedGoals:abandoned, tipsSaved, badges, hasFriends:friends>0?1:0 })
  if (ml) return res.json({ success:true, data:ml })
  const { score, riskBand, reasons } = computeChurnRisk(uniqueLoginDays, calcCount, daysSince, streakBreaks, abandoned)
  return res.json({ success:true, data:{ risk_band:riskBand, risk_score:score, top_risk_factors:reasons } })
})

mlRouter.get('/predict/eco-score', async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.userId)
  if (!user) return res.status(404).json({ success:false })
  const uid = oid(req.userId!)
  const thirtyAgo = new Date(Date.now()-30*86400000), sixtyAgo = new Date(Date.now()-60*86400000)
  const [cur, prev, goalsDone, badges] = await Promise.all([
    CarbonLog.aggregate([{ $match:{ userId:uid, createdAt:{ $gte:thirtyAgo } } }, { $group:{ _id:null, total:{$sum:'$totalKg'}, transport:{$sum:'$transportKg'}, diet:{$sum:'$dietKg'} } }]),
    CarbonLog.aggregate([{ $match:{ userId:uid, createdAt:{ $gte:sixtyAgo, $lt:thirtyAgo } } }, { $group:{ _id:null, total:{$sum:'$totalKg'} } }]),
    Goal.countDocuments({ userId:req.userId, status:'completed' }),
    UserBadge.countDocuments({ userId:req.userId }),
  ])
  const monthlyKg = cur[0]?.total??0, prevMonthlyKg = prev[0]?.total??monthlyKg
  const ml = await mlService.predictEcoScore({ monthly_kg:monthlyKg, prev_monthly_kg:prevMonthlyKg, current_streak:user.currentStreak, country_avg_monthly:180, transport_pct:monthlyKg>0?(cur[0]?.transport??0)/monthlyKg:0.4, diet_pct:monthlyKg>0?(cur[0]?.diet??0)/monthlyKg:0.2, goals_active:0, goals_completed:goalsDone, badges_earned:badges })
  if (ml) { await User.findByIdAndUpdate(req.userId,{ ecoScore:ml.eco_score }); return res.json({ success:true, data:ml }) }
  const score = computeEcoScore(monthlyKg, prevMonthlyKg, user.currentStreak)
  return res.json({ success:true, data:{ eco_score:score, grade:score>=80?'A':score>=65?'B':score>=50?'C':score>=35?'D':'F' } })
})

mlRouter.get('/predict/anomaly', async (req: AuthRequest, res: Response) => {
  const logs = await CarbonLog.find({ userId:req.userId }).sort({ createdAt:-1 }).limit(10)
  if (logs.length < 2) return res.json({ success:true, data:null })
  const latest = logs[0], rest = logs.slice(1)
  const avg = (k: keyof typeof latest) => rest.reduce((s,l)=>s+(l[k] as number),0)/rest.length
  const data = await mlService.detectAnomaly(
    { transport:latest.transportKg, energy:latest.energyKg, diet:latest.dietKg, shopping:latest.shoppingKg, waste:latest.wasteKg },
    { transport:avg('transportKg'), energy:avg('energyKg'), diet:avg('dietKg'), shopping:avg('shoppingKg'), waste:avg('wasteKg') }
  )
  return res.json({ success:true, data })
})

// ── PROFILE ───────────────────────────────────────────────────
export const profileRouter = Router()
profileRouter.use(protect)
profileRouter.patch('/', async (req: AuthRequest, res: Response) => {
  const allowed = ['displayName','country','bio','avatarUrl']
  const updates: Record<string,unknown> = {}
  for (const k of allowed) if (req.body[k]!==undefined) updates[k]=req.body[k]
  return res.json({ success:true, data:await User.findByIdAndUpdate(req.userId,updates,{ new:true }) })
})

// ── CHURN ADMIN ───────────────────────────────────────────────
export const churnRouter = Router()
churnRouter.use(protect, adminOnly)
churnRouter.get('/', async (_req, res: Response) => res.json({ success:true, data:await ChurnScore.find().populate('userId','username displayName ecoScore currentStreak').sort({ score:-1 }) }))
