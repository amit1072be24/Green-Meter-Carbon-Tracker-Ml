import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Flame, TrendingDown, Zap, ArrowRight, Calculator, Target, MapPin, BarChart3 } from 'lucide-react'
import { useAuthStore } from '@/lib/store'
import { useCarbonLogs, useGoals, useCurrentChallenge, useUserBadges } from '@/lib/hooks'
import { aiApi } from '@/lib/api'
import { PageContainer, Card, EcoScoreRing, AICard, ProgressBar, BadgePill, CATEGORY_COLORS, CATEGORY_ICONS, StatCard } from '@/components/ui'

const LEVEL_NAMES = ['Seedling','Sapling','Sprout','Grower','Eco Friend','Eco Ally','Eco Warrior','Green Guardian','Climate Hero']

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

type Log = { _id:string; totalKg:number; transportKg:number; energyKg:number; dietKg:number; shoppingKg:number; wasteKg:number; createdAt:string }
type Goal = { _id:string; title:string; status:string; baselineKg:number; currentKg:number|null; targetKg:number|null; targetDate:string }
type Challenge = { category:string; xpReward:number; title:string; description:string }
type UserBadge = { _id:string; badgeId:{ icon:string; name:string; rarity:string }|null }

export function DashboardPage() {
  const { user } = useAuthStore()
  const { data:logs=[] }       = useCarbonLogs(30)
  const { data:goals=[] }      = useGoals()
  const { data:challenge }     = useCurrentChallenge()
  const { data:userBadges=[] } = useUserBadges()
  const [analysis,  setAnalysis]  = useState('')
  const [tip,       setTip]       = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [tipLoading,setTipLoading]= useState(false)

  const now      = new Date()
  const weekAgo  = new Date(now.getTime()-7*86400000)
  const monthAgo = new Date(now.getTime()-30*86400000)
  const typedLogs   = logs as Log[]
  const weekTotal   = typedLogs.filter(l=>new Date(l.createdAt)>weekAgo).reduce((s,l)=>s+l.totalKg,0)
  const monthTotal  = typedLogs.filter(l=>new Date(l.createdAt)>monthAgo).reduce((s,l)=>s+l.totalKg,0)
  const latestLog   = typedLogs[0]
  const cats = latestLog ? [
    { key:'transport', kg:latestLog.transportKg },{ key:'energy', kg:latestLog.energyKg },
    { key:'diet', kg:latestLog.dietKg },{ key:'shopping', kg:latestLog.shoppingKg },{ key:'waste', kg:latestLog.wasteKg },
  ] : []
  const maxCat      = Math.max(...cats.map(c=>c.kg),0.01)
  const xpMax       = (l:number)=>100*Math.pow(l,2)
  const xpPct       = user?Math.min(100,(user.xp/xpMax(user.level))*100):0
  const activeGoals = (goals as Goal[]).filter(g=>g.status==='active').slice(0,3)
  const ch          = challenge as Challenge|undefined

  useEffect(()=>{
    if(!user||typedLogs.length===0)return
    setAiLoading(true)
    aiApi.call({type:'analyze',profile:user,recentLogs:typedLogs.slice(0,7),goals})
      .then(d=>setAnalysis(d as string)).catch(()=>setAnalysis('Log activities to get AI insights!')).finally(()=>setAiLoading(false))
    setTipLoading(true)
    aiApi.call({type:'daily_tip',profile:user,recentLogs:typedLogs.slice(0,1)})
      .then(d=>setTip(d as string)).catch(()=>setTip('Small daily actions add up to a big annual impact.')).finally(()=>setTipLoading(false))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[user?._id,typedLogs.length])

  return (
    <PageContainer>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">{getGreeting()}, {user?.displayName?.split(' ')[0]} 👋</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Here's your sustainability snapshot.</p>
      </div>
      <Card className="mb-5 flex items-center gap-4 py-3 px-5">
        <div className="flex-shrink-0 bg-gradient-to-br from-green-500 to-green-600 text-white text-xs font-semibold px-2.5 py-1 rounded-lg">LVL {user?.level}</div>
        <div className="flex-1">
          <div className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400 mb-1">
            <span>{LEVEL_NAMES[(user?.level??1)-1]??'Legend'}</span>
            <span className="font-mono">{user?.xp?.toLocaleString()} / {xpMax(user?.level??1).toLocaleString()} XP</span>
          </div>
          <ProgressBar value={xpPct}/>
        </div>
        {(user?.currentStreak??0)>0&&(
          <div className="flex items-center gap-1.5 bg-orange-50 border border-orange-200 px-3 py-1.5 rounded-xl flex-shrink-0">
            <Flame className="w-4 h-4 text-orange-400"/><span className="text-sm font-medium text-orange-700">{user?.currentStreak}d</span>
          </div>
        )}
      </Card>
      <div className="grid grid-cols-5 gap-3 mb-5">
        {[
          {to:'/calculator',icon:<Calculator className="w-5 h-5"/>,label:'Log Activity',sub:'+50 XP',cls:'bg-emerald-600 text-white hover:bg-emerald-700'},
          {to:'/goals',icon:<Target className="w-5 h-5"/>,label:'Goals',sub:`${activeGoals.length} active`,cls:'bg-white dark:bg-zinc-800 border border-emerald-100 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-emerald-50 dark:hover:bg-zinc-700'},
          {to:'/prediction',icon:<TrendingDown className="w-5 h-5"/>,label:'Prediction',sub:'AI Forecast',cls:'bg-white dark:bg-zinc-800 border border-emerald-100 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-emerald-50 dark:hover:bg-zinc-700'},
          {to:'/compare',icon:<MapPin className="w-5 h-5"/>,label:'Compare',sub:'Save CO₂',cls:'bg-white dark:bg-zinc-800 border border-emerald-100 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-emerald-50 dark:hover:bg-zinc-700'},
          {to:'/analytics',icon:<BarChart3 className="w-5 h-5"/>,label:'Analytics',sub:'Trends',cls:'bg-white dark:bg-zinc-800 border border-emerald-100 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-emerald-50 dark:hover:bg-zinc-700'},
        ].map(a=>(
          <Link key={a.to} to={a.to} className={`flex flex-col items-center gap-2 py-4 rounded-2xl transition-all text-center ${a.cls}`}>
            {a.icon}<div><div className="text-sm font-medium">{a.label}</div><div className="text-xs opacity-70">{a.sub}</div></div>
          </Link>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-5 mb-5">
        <Card className="flex flex-col items-center py-6">
          <div className="text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-3">Eco Score</div>
          <EcoScoreRing score={user?.ecoScore??0} size={130}/>
          <div className="mt-3 px-3 py-1 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-400 text-xs font-medium rounded-full">
            {(user?.ecoScore??0)>=70?'Great':(user?.ecoScore??0)>=45?'Good':'Getting started'}
          </div>
          <div className="text-xs text-zinc-400 dark:text-zinc-500 mt-2">Top {Math.round(100-(user?.ecoScore??0))}% in {user?.country}</div>
        </Card>
        <StatCard label="kg CO₂e this week"  value={weekTotal.toFixed(1)}  icon={<TrendingDown className="w-5 h-5 text-emerald-600"/>}/>
        <StatCard label="kg CO₂e this month" value={monthTotal.toFixed(0)} icon={<Zap className="w-5 h-5 text-blue-500"/>}/>
      </div>
      <div className="grid grid-cols-3 gap-5 mb-5">
        <div className="space-y-3">
          <AICard loading={aiLoading} label="ANALYSIS">{analysis||'Log your first activity to get an AI analysis!'}</AICard>
          <AICard loading={tipLoading} label="TIP OF THE DAY">{tip||"Start by logging today's transport."}</AICard>
        </div>
        <Card>
          <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-4">Latest breakdown</div>
          {cats.length===0?<div className="text-sm text-zinc-400 text-center py-8">Log an activity to see breakdown</div>:(
            <div className="space-y-3">{cats.map(c=>(
              <div key={c.key} className="flex items-center gap-3">
                <span className="text-base w-6 text-center">{CATEGORY_ICONS[c.key]}</span>
                <span className="text-sm text-zinc-600 dark:text-zinc-400 w-20 capitalize">{c.key}</span>
                <div className="flex-1 h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700" style={{width:`${(c.kg/maxCat)*100}%`,background:CATEGORY_COLORS[c.key]}}/>
                </div>
                <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono w-14 text-right">{c.kg.toFixed(2)} kg</span>
              </div>
            ))}</div>
          )}
        </Card>
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Active goals</div>
            <Link to="/goals" className="text-xs text-emerald-600 hover:underline flex items-center gap-0.5">View all <ArrowRight className="w-3 h-3"/></Link>
          </div>
          {activeGoals.length===0?(
            <div className="text-center py-8"><div className="text-2xl mb-2">🎯</div><div className="text-sm text-zinc-500 dark:text-zinc-400 mb-3">No goals yet</div><Link to="/goals" className="btn-secondary text-xs py-1.5 px-3">Create a goal</Link></div>
          ):(
            <div className="space-y-4">
              {activeGoals.map(g=>{
                const prog=g.baselineKg>0&&g.currentKg!=null?Math.min(100,((g.baselineKg-g.currentKg)/(g.baselineKg-(g.targetKg??0)))*100):0
                const dl=Math.max(0,Math.round((new Date(g.targetDate).getTime()-Date.now())/86400000))
                return(
                  <div key={g._id}>
                    <div className="flex justify-between text-xs mb-1"><span className="font-medium text-zinc-700 dark:text-zinc-300 truncate pr-2">{g.title}</span><span className="text-emerald-600 font-mono flex-shrink-0">{Math.round(Math.max(0,prog))}%</span></div>
                    <ProgressBar value={Math.max(0,prog)} size="sm"/>
                    <div className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">{dl} days left</div>
                  </div>
                )
              })}
            </div>
          )}
        </Card>
      </div>
      <div className="grid grid-cols-2 gap-5">
        {ch&&(
          <Card className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800/50 flex items-center justify-center text-2xl flex-shrink-0">{CATEGORY_ICONS[ch.category]}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wide">Weekly Challenge</span>
                <span className="text-xs bg-amber-50 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-full">+{ch.xpReward} XP</span>
              </div>
              <div className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{ch.title}</div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">{ch.description}</div>
            </div>
            <Link to="/calculator" className="btn-primary text-xs px-3 py-2 flex-shrink-0">Log</Link>
          </Card>
        )}
        <Card>
          <div className="flex items-center justify-between mb-3"><div className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Recent badges</div><Link to="/profile" className="text-xs text-emerald-600 hover:underline">View all</Link></div>
          {(userBadges as UserBadge[]).length===0?<div className="text-sm text-zinc-400 text-center py-4">Log activities to earn your first badge!</div>:(
            <div className="flex flex-wrap gap-2">
              {(userBadges as UserBadge[]).slice(0,6).map(ub=><BadgePill key={ub._id} icon={ub.badgeId?.icon??'🏅'} label={ub.badgeId?.name??''} rarity={ub.badgeId?.rarity??'common'}/>)}
            </div>
          )}
        </Card>
      </div>
    </PageContainer>
  )
}
