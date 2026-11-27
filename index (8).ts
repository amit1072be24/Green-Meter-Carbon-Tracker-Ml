import mongoose, { Document, Schema } from 'mongoose'
import bcrypt from 'bcryptjs'

// ── User ──────────────────────────────────────────────────────
export interface IUser extends Document {
  _id: mongoose.Types.ObjectId
  username: string; displayName: string; email: string; password: string
  avatarUrl?: string; country: string; bio?: string; role: 'user'|'admin'
  level: number; xp: number; currentStreak: number; longestStreak: number
  ecoScore: number; lastActiveDate?: Date; createdAt: Date; updatedAt: Date
  comparePassword(p: string): Promise<boolean>
}
const userSchema = new Schema<IUser>({
  username:    { type:String, required:true, unique:true, trim:true, lowercase:true, match:[/^[a-z0-9_]+$/,'Invalid username'], minlength:3, maxlength:30 },
  displayName: { type:String, required:true, trim:true, maxlength:50 },
  email:       { type:String, required:true, unique:true, trim:true, lowercase:true },
  password:    { type:String, required:true, minlength:8, select:false },
  avatarUrl:String, country:{ type:String, default:'IN' }, bio:String,
  role:        { type:String, enum:['user','admin'], default:'user' },
  level:       { type:Number, default:1, min:1 },
  xp:          { type:Number, default:0, min:0 },
  currentStreak:  { type:Number, default:0 }, longestStreak: { type:Number, default:0 },
  ecoScore:    { type:Number, default:0, min:0, max:100 }, lastActiveDate:Date,
},{ timestamps:true })
userSchema.pre('save', async function(next) { if(!this.isModified('password'))return next(); this.password=await bcrypt.hash(this.password,12); next() })
userSchema.methods.comparePassword = function(p:string){ return bcrypt.compare(p,this.password) }
export const User = mongoose.model<IUser>('User', userSchema)

// ── CarbonLog ─────────────────────────────────────────────────
export interface ICarbonLog extends Document {
  userId: mongoose.Types.ObjectId; totalKg:number; transportKg:number; energyKg:number
  dietKg:number; shoppingKg:number; wasteKg:number; inputs:Record<string,unknown>; notes?:string; createdAt:Date
}
const carbonLogSchema = new Schema<ICarbonLog>({
  userId:     { type:Schema.Types.ObjectId, ref:'User', required:true, index:true },
  totalKg:    { type:Number, required:true, min:0 },
  transportKg:{ type:Number, default:0 }, energyKg:{ type:Number, default:0 },
  dietKg:     { type:Number, default:0 }, shoppingKg:{ type:Number, default:0 }, wasteKg:{ type:Number, default:0 },
  inputs:     { type:Schema.Types.Mixed, default:{} }, notes:String,
},{ timestamps:true })
carbonLogSchema.index({ userId:1, createdAt:-1 })
export const CarbonLog = mongoose.model<ICarbonLog>('CarbonLog', carbonLogSchema)

// ── Goal ──────────────────────────────────────────────────────
export interface IGoal extends Document {
  userId:mongoose.Types.ObjectId; type:string; title:string; description?:string
  targetReductionPct?:number; targetKg?:number; baselineKg:number; currentKg?:number
  targetDate:Date; status:'active'|'completed'|'failed'|'paused'; createdAt:Date; updatedAt:Date
}
const goalSchema = new Schema<IGoal>({
  userId:     { type:Schema.Types.ObjectId, ref:'User', required:true, index:true },
  type:       { type:String, required:true },
  title:      { type:String, required:true, maxlength:100 },
  description:String, targetReductionPct:Number, targetKg:Number,
  baselineKg: { type:Number, required:true }, currentKg:Number,
  targetDate: { type:Date, required:true },
  status:     { type:String, enum:['active','completed','failed','paused'], default:'active' },
},{ timestamps:true })
export const Goal = mongoose.model<IGoal>('Goal', goalSchema)

// ── Badge ─────────────────────────────────────────────────────
export interface IBadge extends Document { code:string; name:string; description:string; icon:string; xpReward:number; rarity:string; criteria:Record<string,unknown> }
const badgeSchema = new Schema<IBadge>({ code:{type:String,required:true,unique:true}, name:{type:String,required:true}, description:{type:String,required:true}, icon:{type:String,required:true}, xpReward:{type:Number,default:50}, rarity:{type:String,enum:['common','rare','epic','legendary'],default:'common'}, criteria:{type:Schema.Types.Mixed,default:{}} })
export const Badge = mongoose.model<IBadge>('Badge', badgeSchema)

// ── UserBadge ─────────────────────────────────────────────────
export interface IUserBadge extends Document { userId:mongoose.Types.ObjectId; badgeId:mongoose.Types.ObjectId; earnedAt:Date }
const userBadgeSchema = new Schema<IUserBadge>({ userId:{type:Schema.Types.ObjectId,ref:'User',required:true}, badgeId:{type:Schema.Types.ObjectId,ref:'Badge',required:true}, earnedAt:{type:Date,default:Date.now} })
userBadgeSchema.index({ userId:1, badgeId:1 },{ unique:true })
export const UserBadge = mongoose.model<IUserBadge>('UserBadge', userBadgeSchema)

// ── Friendship ────────────────────────────────────────────────
export interface IFriendship extends Document { userId:mongoose.Types.ObjectId; friendId:mongoose.Types.ObjectId; status:string; createdAt:Date }
const friendshipSchema = new Schema<IFriendship>({ userId:{type:Schema.Types.ObjectId,ref:'User',required:true}, friendId:{type:Schema.Types.ObjectId,ref:'User',required:true}, status:{type:String,enum:['pending','accepted','blocked'],default:'accepted'} },{ timestamps:true })
friendshipSchema.index({ userId:1, friendId:1 },{ unique:true })
export const Friendship = mongoose.model<IFriendship>('Friendship', friendshipSchema)

// ── Challenge ─────────────────────────────────────────────────
export interface IChallenge extends Document { weekStart:Date; title:string; description:string; category:string; xpReward:number; targetMetric?:string; targetValue?:number }
const challengeSchema = new Schema<IChallenge>({ weekStart:{type:Date,required:true,unique:true}, title:{type:String,required:true}, description:{type:String,required:true}, category:{type:String,required:true}, xpReward:{type:Number,default:150}, targetMetric:String, targetValue:Number })
export const Challenge = mongoose.model<IChallenge>('Challenge', challengeSchema)

// ── Tip ───────────────────────────────────────────────────────
export interface ITip extends Document { userId?:mongoose.Types.ObjectId; category:string; title:string; content:string; estimatedKgSaved?:number; source:'ai'|'curated'; isSaved:boolean; isLiked:boolean; createdAt:Date }
const tipSchema = new Schema<ITip>({ userId:{type:Schema.Types.ObjectId,ref:'User',index:true}, category:{type:String,required:true}, title:{type:String,required:true}, content:{type:String,required:true}, estimatedKgSaved:Number, source:{type:String,enum:['ai','curated'],default:'curated'}, isSaved:{type:Boolean,default:false}, isLiked:{type:Boolean,default:false} },{ timestamps:true })
export const Tip = mongoose.model<ITip>('Tip', tipSchema)

// ── EngagementEvent ───────────────────────────────────────────
export interface IEngagementEvent extends Document { userId:mongoose.Types.ObjectId; eventType:string; metadata?:Record<string,unknown>; createdAt:Date }
const engagementEventSchema = new Schema<IEngagementEvent>({ userId:{type:Schema.Types.ObjectId,ref:'User',required:true,index:true}, eventType:{type:String,required:true}, metadata:{type:Schema.Types.Mixed,default:{}} },{ timestamps:true })
engagementEventSchema.index({ userId:1, createdAt:-1 })
export const EngagementEvent = mongoose.model<IEngagementEvent>('EngagementEvent', engagementEventSchema)

// ── ChurnScore ────────────────────────────────────────────────
export interface IChurnScore extends Document { userId:mongoose.Types.ObjectId; riskBand:string; score:number; reasons:string[]; computedAt:Date }
const churnScoreSchema = new Schema<IChurnScore>({ userId:{type:Schema.Types.ObjectId,ref:'User',required:true,unique:true}, riskBand:{type:String,enum:['low','medium','high'],required:true}, score:{type:Number,required:true}, reasons:[String], computedAt:{type:Date,default:Date.now} })
export const ChurnScore = mongoose.model<IChurnScore>('ChurnScore', churnScoreSchema)

// ── RouteTrip ─────────────────────────────────────────────────
export interface IRouteTrip extends Document { userId:mongoose.Types.ObjectId; origin:string; originLat?:number; originLng?:number; destination:string; destinationLat?:number; destinationLng?:number; distanceKm:number; mode:string; kgCo2e:number; savedKg?:number; createdAt:Date }
const routeTripSchema = new Schema<IRouteTrip>({ userId:{type:Schema.Types.ObjectId,ref:'User',required:true,index:true}, origin:{type:String,required:true}, originLat:Number, originLng:Number, destination:{type:String,required:true}, destinationLat:Number, destinationLng:Number, distanceKm:{type:Number,required:true}, mode:{type:String,required:true}, kgCo2e:{type:Number,required:true}, savedKg:Number },{ timestamps:true })
export const RouteTrip = mongoose.model<IRouteTrip>('RouteTrip', routeTripSchema)

// re-export all from one place
export { Badge as default }
