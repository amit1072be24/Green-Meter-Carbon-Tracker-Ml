import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { clsx } from 'clsx'
import { ChevronRight, ChevronLeft, CheckCircle, Plus, Clock, XCircle as XIcon, Flame as FlameIcon, Bookmark, Zap as ZapIcon, Brain, CheckCircle as CheckOk, XCircle as XBad } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { Line as LineChart, Bar, Doughnut } from 'react-chartjs-2'
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend, Filler } from 'chart.js'
import { MapContainer, TileLayer, Polyline, Marker } from 'react-leaflet'
import { useQuery } from '@tanstack/react-query'
import { PageContainer, PageHeader, Card, Button, Input, Select, ProgressBar, AICard, EcoScoreRing, BadgePill, EmptyState, CATEGORY_COLORS, CATEGORY_ICONS } from '@/components/ui'
import { useLogCarbon, useGoals, useCreateGoal, useUpdateGoal, useGlobalLeaderboard, useFriendsLeaderboard, useTips, useSaveTip, useCarbonLogs, useWeeklyEmissions, usePredictions, useSaveTrip, useAllBadges, useUserBadges, useChurnScores, useUpdateProfile, useRouteTrips } from '@/lib/hooks'
import { useAuthStore } from '@/lib/store'
import { aiApi, mlApi } from '@/lib/api'

ChartJS.register(ArcElement, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend, Filler)

// ─────────────────────────────────────────────────────────────
// CALCULATOR
// ─────────────────────────────────────────────────────────────
const STEPS = [
  { id:'transport', label:'Transport', icon:'🚗' },
  { id:'energy',    label:'Energy',    icon:'⚡' },
  { id:'diet',      label:'Diet',      icon:'🥗' },
  { id:'shopping',  label:'Shopping',  icon:'🛍️' },
  { id:'waste',     label:'Waste',     icon:'♻️' },
]

export function CalculatorPage() {
  const [step, setStep] = useState(0)
  const [inputs, setInputs] = useState<Record<string,unknown>>({})
  const { mutateAsync: logCarbon, isPending } = useLogCarbon()
  const navigate = useNavigate()

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement>) => {
    const t = e.target as HTMLInputElement
    setInputs(p => ({ ...p, [k]: t.type==='checkbox' ? t.checked : t.value==='' ? undefined : isNaN(+t.value) ? t.value : +t.value }))
  }

  const forms = [
    <div key="t" className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
      <Input label="Car (km/week)" type="number" min={0} value={(inputs.carKm as number)??''} onChange={set('carKm')} placeholder="0"/>
      <Select label="Fuel type" value={(inputs.carFuelType as string)??'petrol'} onChange={set('carFuelType')}>
        <option value="petrol">Petrol</option><option value="diesel">Diesel</option><option value="hybrid">Hybrid</option><option value="electric">Electric</option>
      </Select>
      <Input label="Bus (km/week)" type="number" min={0} value={(inputs.busKm as number)??''} onChange={set('busKm')} placeholder="0"/>
      <Input label="Train (km/week)" type="number" min={0} value={(inputs.trainKm as number)??''} onChange={set('trainKm')} placeholder="0"/>
      <Input label="Flights (km/week)" type="number" min={0} value={(inputs.flightKm as number)??''} onChange={set('flightKm')} placeholder="0"/>
      <Input label="Cycling (km/week)" type="number" min={0} value={(inputs.bikeKm as number)??''} onChange={set('bikeKm')} placeholder="0"/>
    </div>,
    <div key="e" className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
      <Input label="Electricity (kWh/week)" type="number" min={0} value={(inputs.electricityKwh as number)??''} onChange={set('electricityKwh')} placeholder="70"/>
      <Select label="Source" value={(inputs.electricitySource as string)??'grid'} onChange={set('electricitySource')}>
        <option value="grid">Grid</option><option value="mixed">Mixed/Solar</option><option value="renewable">100% Renewable</option>
      </Select>
      <Input label="Gas (kWh/week)" type="number" min={0} value={(inputs.gasKwh as number)??''} onChange={set('gasKwh')} placeholder="30"/>
      <Input label="LPG (kg/week)" type="number" min={0} value={(inputs.lpgKg as number)??''} onChange={set('lpgKg')} placeholder="2"/>
    </div>,
    <div key="d" className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
      {[['beefMeals','🥩 Beef/lamb','~3.0 kg CO₂e/meal'],['porkMeals','🐷 Pork','~1.2 kg CO₂e/meal'],['poultryMeals','🍗 Poultry','~0.65 kg CO₂e/meal'],['fishMeals','🐟 Fish','~0.9 kg CO₂e/meal'],['vegetarianMeals','🥦 Vegetarian','~0.3 kg CO₂e/meal'],['veganMeals','🌱 Vegan','~0.2 kg CO₂e/meal']].map(([k,l,h])=>(
        <div key={k}>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">{l} <span className="text-zinc-400 text-xs font-normal">{h}</span></label>
          <input type="number" min={0} max={21} value={(inputs[k] as number)??''} onChange={set(k)} placeholder="0" className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"/>
        </div>
      ))}
    </div>,
    <div key="s" className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
      <Input label="👗 Clothing (₹/week)" type="number" min={0} value={(inputs.clothingSpend as number)??''} onChange={set('clothingSpend')} placeholder="0"/>
      <Input label="📱 Electronics (₹/week)" type="number" min={0} value={(inputs.electronicsSpend as number)??''} onChange={set('electronicsSpend')} placeholder="0"/>
      <Input label="🏠 Household (₹/week)" type="number" min={0} value={(inputs.householdSpend as number)??''} onChange={set('householdSpend')} placeholder="0"/>
      <Input label="🛒 Other (₹/week)" type="number" min={0} value={(inputs.otherSpend as number)??''} onChange={set('otherSpend')} placeholder="0"/>
    </div>,
    <div key="w" className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        <Input label="Waste generated (kg/week)" type="number" min={0} value={(inputs.wasteKg as number)??''} onChange={set('wasteKg')} placeholder="3"/>
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Recycling rate: <strong>{(inputs.recyclingPct as number)??0}%</strong></label>
          <input type="range" min={0} max={100} step={5} value={(inputs.recyclingPct as number)??0} onChange={set('recyclingPct')} className="w-full accent-emerald-600"/>
        </div>
      </div>
      <label className="flex items-center gap-3 cursor-pointer">
        <input type="checkbox" checked={(inputs.composting as boolean)??false} onChange={set('composting')} className="w-4 h-4 accent-emerald-600"/>
        <span className="text-sm text-zinc-700">I compost food waste (saves ~0.1 kg CO₂e/week)</span>
      </label>
    </div>,
  ]

  return (
    <PageContainer>
      <PageHeader title="Carbon Calculator" subtitle="Track your weekly footprint across all 5 categories"/>
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {STEPS.map((s,i)=>(
          <button key={s.id} onClick={()=>i<step&&setStep(i)} className={clsx('flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all flex-shrink-0', i===step?'bg-emerald-600 text-white shadow-sm':i<step?'bg-emerald-100 text-emerald-700 cursor-pointer hover:bg-emerald-200':'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-400 cursor-default')}>
            {i<step?<CheckCircle className="w-4 h-4"/>:<span>{s.icon}</span>}{s.label}
          </button>
        ))}
      </div>
      <ProgressBar value={step+1} max={STEPS.length} label={`Step ${step+1} of ${STEPS.length}`}/>
      <Card className="my-6">
        <div className="flex items-center gap-3 mb-6 pb-5 border-b border-zinc-100">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-xl">{STEPS[step].icon}</div>
          <div><h2 className="font-semibold text-zinc-900">{STEPS[step].label}</h2><p className="text-xs text-zinc-500">Enter your weekly average</p></div>
        </div>
        {forms[step]}
      </Card>
      <div className="flex justify-between">
        <Button variant="ghost" onClick={()=>setStep(s=>s-1)} disabled={step===0}><ChevronLeft className="w-4 h-4"/> Back</Button>
        {step<STEPS.length-1
          ? <Button onClick={()=>setStep(s=>s+1)}>Next <ChevronRight className="w-4 h-4"/></Button>
          : <Button onClick={async()=>{await logCarbon(inputs);navigate('/results')}} loading={isPending}>Calculate my footprint 🌿</Button>
        }
      </div>
    </PageContainer>
  )
}

// ─────────────────────────────────────────────────────────────
// RESULTS
// ─────────────────────────────────────────────────────────────
export function ResultsPage() {
  const { data:logs=[] } = useCarbonLogs(1)
  const { user } = useAuthStore()
  const [recs, setRecs] = useState<{rank:number;category:string;title:string;action:string;estimatedKgSaved:number}[]>([])
  const [loading, setLoading] = useState(false)
  type L={_id:string;totalKg:number;transportKg:number;energyKg:number;dietKg:number;shoppingKg:number;wasteKg:number}
  const log = (logs as L[])[0]

  useEffect(()=>{
    if(!user||!log)return
    setLoading(true)
    aiApi.call({type:'recommend',profile:user,recentLogs:[log]})
      .then(d=>setRecs(Array.isArray(d)?d:[]))
      .catch(()=>{})
      .finally(()=>setLoading(false))
  },[user?._id,log?._id])

  if(!log) return <PageContainer><EmptyState icon="📊" title="No results yet" description="Log your first activity to see results." action={<Link to="/calculator"><Button>Go to Calculator</Button></Link>}/></PageContainer>

  const cats=[{key:'transport',kg:log.transportKg},{key:'energy',kg:log.energyKg},{key:'diet',kg:log.dietKg},{key:'shopping',kg:log.shoppingKg},{key:'waste',kg:log.wasteKg}].filter(c=>c.kg>0)

  return (
    <PageContainer>
      <PageHeader title="Your Results" subtitle="AI breakdown and recommendations"/>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6 mb-6">
        <Card className="flex flex-col items-center justify-center text-center py-8">
          <div className="text-xs text-zinc-400 uppercase tracking-wider mb-2">Total this week</div>
          <div className="text-5xl font-semibold font-mono text-zinc-900">{log.totalKg.toFixed(1)}</div>
          <div className="text-lg text-zinc-400 mt-1">kg CO₂e</div>
          <div className={clsx('mt-3 px-3 py-1 rounded-full text-sm font-medium',log.totalKg<45?'bg-emerald-100 text-emerald-700':'bg-red-100 text-red-700')}>
            {log.totalKg<45?'✓ Below country avg':'↑ Above country avg'}
          </div>
        </Card>
        <Card className="flex items-center justify-center">
          <div className="w-48 h-48">
            <Doughnut data={{labels:cats.map(c=>c.key),datasets:[{data:cats.map(c=>c.kg),backgroundColor:cats.map(c=>CATEGORY_COLORS[c.key]),borderWidth:0}]}} options={{plugins:{legend:{display:false}},cutout:'65%'}}/>
          </div>
        </Card>
        <Card>
          <div className="text-sm font-medium text-zinc-700 mb-4">By category</div>
          <div className="space-y-3">
            {cats.sort((a,b)=>b.kg-a.kg).map(c=>(
              <div key={c.key} className="flex items-center gap-3">
                <span>{CATEGORY_ICONS[c.key]}</span>
                <div className="flex-1">
                  <div className="flex justify-between text-xs mb-1"><span className="capitalize text-zinc-600">{c.key}</span><span className="font-mono text-zinc-500">{c.kg.toFixed(2)} kg</span></div>
                  <div className="h-2 bg-zinc-100 rounded-full overflow-hidden"><div className="h-full rounded-full" style={{width:`${(c.kg/log.totalKg)*100}%`,background:CATEGORY_COLORS[c.key]}}/></div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <h2 className="text-base font-semibold text-zinc-800 dark:text-zinc-200 mb-3 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"/> AI recommendations
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 mb-6">
        {loading?[1,2,3].map(i=><AICard key={i} loading label={`Tip ${i}`}/>):
         recs.length>0?recs.map(r=>(
          <div key={r.rank} className="bg-white dark:bg-zinc-900 border border-emerald-100 dark:border-zinc-800 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-lg">{CATEGORY_ICONS[r.category]??'🌿'}</span>
              <span className="text-xs font-semibold text-emerald-600 uppercase">{r.category}</span>
              <span className="ml-auto text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">−{r.estimatedKgSaved} kg</span>
            </div>
            <h3 className="font-medium text-zinc-900 text-sm mb-1">{r.title}</h3>
            <p className="text-xs text-zinc-500 leading-relaxed">{r.action}</p>
          </div>
         )):<div className="col-span-3 text-center py-8 text-zinc-400 text-sm">Log more activities for AI recommendations.</div>}
      </div>
      <div className="flex gap-3">
        <Link to="/dashboard"><Button>View Dashboard</Button></Link>
        <Link to="/calculator"><Button variant="secondary">Log another</Button></Link>
        <Link to="/prediction"><Button variant="ghost">See forecast →</Button></Link>
      </div>
    </PageContainer>
  )
}

// ─────────────────────────────────────────────────────────────
// GOALS
// ─────────────────────────────────────────────────────────────
export function GoalsPage() {
  const { data:goals=[], isLoading } = useGoals()
  const { data:logs=[] } = useCarbonLogs(4)
  const { mutateAsync:createGoal, isPending } = useCreateGoal()
  const { mutateAsync:updateGoal } = useUpdateGoal()
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ title:'', type:'reduce_total', targetReductionPct:15, targetDate:new Date(Date.now()+60*86400000).toISOString().split('T')[0], description:'' })
  const baseline = (logs as {totalKg:number}[]).reduce((s,l)=>s+l.totalKg,0)/Math.max(logs.length,1)
  const targetKg = baseline*(1-form.targetReductionPct/100)
  type G={_id:string;title:string;description?:string;status:string;baselineKg:number;currentKg:number|null;targetKg:number|null;targetDate:string}
  const active = (goals as G[]).filter(g=>g.status==='active')
  const done   = (goals as G[]).filter(g=>g.status==='completed')
  const si=(s:string)=>s==='completed'?<CheckOk className="w-4 h-4 text-emerald-500"/>:s==='failed'?<XBad className="w-4 h-4 text-red-500"/>:<Clock className="w-4 h-4 text-amber-500"/>
  const sc=(s:string)=>s==='completed'?'bg-emerald-50 text-emerald-700 border-emerald-200':s==='failed'?'bg-red-50 text-red-700 border-red-200':'bg-amber-50 text-amber-700 border-amber-200'

  return (
    <PageContainer>
      <PageHeader title="Goals" subtitle="Set targets and track your progress" action={<Button onClick={()=>setShowCreate(true)}><Plus className="w-4 h-4"/> New goal</Button>}/>
      {showCreate && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <Card className="w-full max-w-md">
            <h2 className="text-lg font-semibold mb-5">Create a goal</h2>
            <div className="space-y-4">
              <Input label="Title" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} placeholder="e.g. Cut transport by 20%"/>
              <Select label="Type" value={form.type} onChange={e=>setForm(f=>({...f,type:e.target.value}))}>
                <option value="reduce_total">Total footprint</option><option value="reduce_transport">Transport</option>
                <option value="reduce_energy">Energy</option><option value="reduce_diet">Diet</option>
                <option value="reduce_shopping">Shopping</option><option value="reduce_waste">Waste</option>
              </Select>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Reduction: {form.targetReductionPct}%</label>
                <input type="range" min={5} max={50} step={5} value={form.targetReductionPct} onChange={e=>setForm(f=>({...f,targetReductionPct:+e.target.value}))} className="w-full accent-emerald-600"/>
                <div className="text-xs text-zinc-400 mt-1">Target: {targetKg.toFixed(1)} kg (baseline: {baseline.toFixed(1)} kg/week)</div>
              </div>
              <Input label="Target date" type="date" value={form.targetDate} onChange={e=>setForm(f=>({...f,targetDate:e.target.value}))}/>
              <Input label="Notes (optional)" value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} placeholder="Why this matters…"/>
            </div>
            <div className="flex gap-3 mt-6">
              <Button variant="ghost" onClick={()=>setShowCreate(false)} className="flex-1">Cancel</Button>
              <Button loading={isPending} disabled={!form.title} className="flex-1" onClick={async()=>{await createGoal({...form,baselineKg:baseline,targetKg});setShowCreate(false)}}>Create</Button>
            </div>
          </Card>
        </div>
      )}
      {isLoading?<div className="text-center py-20 text-zinc-400">Loading…</div>
       :goals.length===0?<EmptyState icon="🎯" title="No goals yet" description="Create your first sustainability goal." action={<Button onClick={()=>setShowCreate(true)}><Plus className="w-4 h-4"/> Create goal</Button>}/>
       :<div className="space-y-6">{([['Active',active],['Completed',done]] as[string,G[]][]).map(([lbl,list])=>list.length>0&&(
        <section key={lbl}>
          <h2 className="text-sm font-semibold text-zinc-500 uppercase tracking-wide mb-3">{lbl} — {list.length}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            {list.map(g=>{
              const prog=g.baselineKg>0&&g.currentKg!=null?Math.min(100,((g.baselineKg-g.currentKg)/(g.baselineKg-(g.targetKg??0)))*100):0
              const dl=Math.max(0,Math.round((new Date(g.targetDate).getTime()-Date.now())/86400000))
              return(
                <Card key={g._id}>
                  <div className="flex items-start justify-between mb-3"><div className="flex items-center gap-2">{si(g.status)}<h3 className="font-medium text-sm">{g.title}</h3></div><span className={clsx('text-xs px-2 py-0.5 rounded-full border font-medium',sc(g.status))}>{g.status}</span></div>
                  {g.description&&<p className="text-xs text-zinc-500 mb-3">{g.description}</p>}
                  <div className="mb-3"><div className="flex justify-between text-xs mb-1"><span>Progress</span><span className="font-mono text-emerald-600">{Math.round(Math.max(0,prog))}%</span></div><ProgressBar value={Math.max(0,prog)} size="sm"/></div>
                  <div className="flex justify-between text-xs text-zinc-400"><span>Baseline: {g.baselineKg.toFixed(1)} kg</span><span>{dl>0?`${dl}d left`:'Due'}</span></div>
                  {g.status==='active'&&prog>=100&&<Button size="sm" className="mt-3 w-full" onClick={()=>updateGoal({id:g._id,status:'completed'})}>Mark completed 🎉</Button>}
                </Card>
              )
            })}
          </div>
        </section>
       ))}</div>}
    </PageContainer>
  )
}

// ─────────────────────────────────────────────────────────────
// LEADERBOARD
// ─────────────────────────────────────────────────────────────
export function LeaderboardPage() {
  const [tab, setTab] = useState<'global'|'friends'>('global')
  const { data:global=[] } = useGlobalLeaderboard()
  const { data:friends=[] } = useFriendsLeaderboard()
  const { user } = useAuthStore()
  type E={_id:string;username:string;displayName:string;ecoScore:number;level:number;currentStreak:number}
  const entries = (tab==='global'?global:friends) as E[]
  return (
    <PageContainer>
      <PageHeader title="Leaderboard" subtitle="Global and friends rankings"/>
      <div className="flex gap-2 mb-6">
        {(['global','friends'] as const).map(t=>(
          <button key={t} onClick={()=>setTab(t)} className={clsx('px-4 py-2 rounded-xl text-sm font-medium transition-all capitalize',tab===t?'bg-emerald-600 text-white':'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-emerald-50 dark:hover:bg-zinc-800')}>
            {t==='global'?'🌍 Global':'👥 Friends'}
          </button>
        ))}
      </div>
      <Card>
        <div className="divide-y divide-zinc-50">
          {entries.map((e,i)=>(
            <div key={e._id} className={clsx('flex items-center gap-4 px-2 py-3.5 rounded-xl',e._id===user?._id&&'bg-emerald-50')}>
              <div className="w-7 text-center font-semibold text-sm text-zinc-400">{i<3?['🥇','🥈','🥉'][i]:i+1}</div>
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-white text-xs font-semibold">{e.displayName.slice(0,2).toUpperCase()}</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium flex items-center gap-2">{e.displayName}{e._id===user?._id&&<span className="text-xs bg-emerald-600 text-white px-1.5 py-0.5 rounded">You</span>}</div>
                <div className="text-xs text-zinc-500">@{e.username} · Lv {e.level}</div>
              </div>
              <div className="flex items-center gap-1 text-orange-500"><FlameIcon className="w-3.5 h-3.5"/><span className="text-xs font-medium">{e.currentStreak}d</span></div>
              <div className="text-right"><div className="text-sm font-semibold font-mono">{Number(e.ecoScore).toFixed(0)}</div><div className="text-xs text-zinc-400">eco score</div></div>
            </div>
          ))}
          {entries.length===0&&<div className="text-center py-12 text-zinc-400 text-sm">{tab==='friends'?'Add friends to see ranking!':'No data yet.'}</div>}
        </div>
      </Card>
    </PageContainer>
  )
}

// ─────────────────────────────────────────────────────────────
// TIPS
// ─────────────────────────────────────────────────────────────
export function TipsPage() {
  const [cat, setCat] = useState<string|undefined>()
  const { data:tips=[] } = useTips(cat)
  const { mutate:saveTip } = useSaveTip()
  type T={_id:string;title:string;content:string;category:string;source:string;estimatedKgSaved:number|null;isSaved:boolean}
  return (
    <PageContainer>
      <PageHeader title="Eco Tips" subtitle="Curated + AI-generated actions"/>
      <div className="flex gap-2 mb-6 flex-wrap">
        <button onClick={()=>setCat(undefined)} className={clsx('px-3 py-1.5 rounded-xl text-sm font-medium transition-all',!cat?'bg-emerald-600 text-white':'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400')}>All</button>
        {['transport','energy','diet','shopping','waste','general'].map(c=>(
          <button key={c} onClick={()=>setCat(c)} className={clsx('px-3 py-1.5 rounded-xl text-sm font-medium capitalize flex items-center gap-1.5 transition-all',cat===c?'bg-emerald-600 text-white':'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400')}>
            {CATEGORY_ICONS[c]} {c}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        {(tips as T[]).map(tip=>(
          <Card key={tip._id} className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span>{CATEGORY_ICONS[tip.category]}</span>
              <span className="text-xs font-semibold uppercase tracking-wide" style={{color:CATEGORY_COLORS[tip.category]}}>{tip.category}</span>
              {tip.source==='ai'&&<span className="ml-auto flex items-center gap-1 text-xs bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full"><ZapIcon className="w-2.5 h-2.5"/> AI</span>}
            </div>
            <h3 className="font-medium text-sm text-zinc-900">{tip.title}</h3>
            <p className="text-xs text-zinc-500 leading-relaxed flex-1">{tip.content}</p>
            <div className="flex items-center justify-between pt-2 border-t border-zinc-50">
              {tip.estimatedKgSaved&&<span className="text-xs text-emerald-600 font-medium">−{tip.estimatedKgSaved} kg/week</span>}
              <button onClick={()=>saveTip(tip._id)} className="p-1.5 hover:bg-emerald-50 rounded-lg ml-auto"><Bookmark className={clsx('w-4 h-4',tip.isSaved?'text-emerald-600 fill-emerald-600':'text-zinc-400')}/></button>
            </div>
          </Card>
        ))}
        {tips.length===0&&<div className="col-span-2 text-center py-12 text-zinc-400">No tips found.</div>}
      </div>
    </PageContainer>
  )
}

// ─────────────────────────────────────────────────────────────
// HISTORY
// ─────────────────────────────────────────────────────────────
export function HistoryPage() {
  const { data:logs=[], isLoading } = useCarbonLogs(100)
  const [expanded, setExpanded] = useState<string|null>(null)
  type L={_id:string;totalKg:number;transportKg:number;energyKg:number;dietKg:number;shoppingKg:number;wasteKg:number;createdAt:string}
  return (
    <PageContainer>
      <PageHeader title="History" subtitle="All your past carbon calculations"/>
      {isLoading?<div className="text-center py-20 text-zinc-400">Loading…</div>
       :logs.length===0?<EmptyState icon="📜" title="No history yet" description="Your logged activities will appear here." action={<Link to="/calculator"><Button>Log first activity</Button></Link>}/>
       :<Card className="divide-y divide-zinc-50">
        {(logs as L[]).map(log=>(
          <div key={log._id}>
            <button onClick={()=>setExpanded(expanded===log._id?null:log._id)} className="w-full flex items-center gap-4 px-2 py-4 hover:bg-zinc-50 rounded-xl text-left">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-lg flex-shrink-0">🌿</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-zinc-800">{format(new Date(log.createdAt),'MMM d, yyyy')}</div>
                <div className="text-xs text-zinc-400">{format(new Date(log.createdAt),'EEEE · h:mm a')}</div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-base font-semibold font-mono">{log.totalKg.toFixed(2)}</div>
                <div className="text-xs text-zinc-400">kg CO₂e</div>
              </div>
              <span className="text-zinc-300 text-xs ml-2">{expanded===log._id?'▲':'▼'}</span>
            </button>
            {expanded===log._id&&(
              <div className="px-2 pb-4 grid grid-cols-5 gap-3">
                {([['🚗','transport',log.transportKg],['⚡','energy',log.energyKg],['🥗','diet',log.dietKg],['🛍️','shopping',log.shoppingKg],['♻️','waste',log.wasteKg]] as[string,string,number][]).map(([icon,cat,kg])=>(
                  <div key={cat} className="bg-zinc-50 rounded-xl p-3 text-center">
                    <div className="text-xl mb-1">{icon}</div>
                    <div className="text-xs text-zinc-500 capitalize">{cat}</div>
                    <div className="text-sm font-semibold font-mono">{Number(kg).toFixed(2)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </Card>}
    </PageContainer>
  )
}

// ─────────────────────────────────────────────────────────────
// ANALYTICS
// ─────────────────────────────────────────────────────────────
export function AnalyticsPage() {
  const { data:weekly=[] } = useWeeklyEmissions(16)
  type W={weekStart:string;totalKg:number;transportKg:number;energyKg:number;dietKg:number;shoppingKg:number;wasteKg:number}
  const rows = weekly as W[]
  const labels = rows.map(w=>format(parseISO(w.weekStart),'MMM d'))
  const total  = rows.map(w=>Number(w.totalKg))
  const opts = { responsive:true, maintainAspectRatio:false, plugins:{legend:{position:'bottom' as const,labels:{font:{family:'DM Sans'},boxWidth:12}}}, scales:{x:{grid:{display:false},ticks:{font:{family:'DM Mono',size:10}}},y:{grid:{color:'rgba(0,0,0,0.04)'},ticks:{font:{family:'DM Mono',size:10},callback:(v:unknown)=>`${v}kg`}}} }
  const lat=total[total.length-1]??0, prev=total[total.length-2]??lat
  const wow=prev>0?((lat-prev)/prev*100).toFixed(1):'0'
  const nonZero=total.filter(v=>v>0)
  return (
    <PageContainer>
      <PageHeader title="Analytics" subtitle="Detailed emission trends and insights"/>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 mb-6">
        {[{label:'Latest week',value:`${lat.toFixed(1)} kg`,sub:`${Number(wow)<=0?'↓':'↑'} ${Math.abs(Number(wow))}% vs prior week`,good:Number(wow)<=0},{label:'Best week',value:`${(nonZero.length?Math.min(...nonZero):0).toFixed(1)} kg`,sub:'lowest recorded',good:true},{label:'Weeks tracked',value:`${rows.length}`,sub:'total data points',good:true}].map(s=>(
          <Card key={s.label}><div className="text-xs text-zinc-400 mb-1">{s.label}</div><div className="text-2xl font-semibold font-mono">{s.value}</div><div className={clsx('text-xs mt-1',s.good?'text-emerald-600':'text-red-600')}>{s.sub}</div></Card>
        ))}
      </div>
      <div className="space-y-5">
        <Card>
          <div className="text-sm font-medium text-zinc-700 mb-4">Total emissions over time</div>
          <div className="h-56">{rows.length>0?<LineChart data={{labels,datasets:[{label:'Total kg CO₂e',data:total,borderColor:'#16A34A',backgroundColor:'rgba(22,163,74,0.08)',fill:true,tension:0.4,pointRadius:4,borderWidth:2.5}]}} options={opts}/>:<div className="text-center py-16 text-zinc-400 text-sm">Log more activities!</div>}</div>
        </Card>
        <Card>
          <div className="text-sm font-medium text-zinc-700 mb-4">Breakdown by category (stacked)</div>
          <div className="h-56">{rows.length>0?<Bar data={{labels,datasets:[{label:'Transport',data:rows.map(w=>Number(w.transportKg)),backgroundColor:'#16A34A'},{label:'Energy',data:rows.map(w=>Number(w.energyKg)),backgroundColor:'#3B82F6'},{label:'Diet',data:rows.map(w=>Number(w.dietKg)),backgroundColor:'#F59E0B'},{label:'Shopping',data:rows.map(w=>Number(w.shoppingKg)),backgroundColor:'#8B5CF6'},{label:'Waste',data:rows.map(w=>Number(w.wasteKg)),backgroundColor:'#EF4444'}]}} options={{...opts,scales:{x:{...opts.scales.x,stacked:true},y:{...opts.scales.y,stacked:true}}}}/>:<div className="text-center py-16 text-zinc-400 text-sm">Log activities to see breakdown.</div>}</div>
        </Card>
      </div>
    </PageContainer>
  )
}

// ─────────────────────────────────────────────────────────────
// PREDICTION
// ─────────────────────────────────────────────────────────────
export function PredictionPage() {
  const { data:predictions=[] } = usePredictions(90)
  const { data:weekly=[] } = useWeeklyEmissions(12)
  const { user } = useAuthStore()
  const [cd,setCd]=useState(0); const [md,setMd]=useState(0)
  const [narr,setNarr]=useState(''); const [scen,setScen]=useState(''); const [nl,setNl]=useState(false)
  type W={weekStart:string;totalKg:number}; type P={forecastDate:string;predictedKg:number}
  const rows=weekly as W[]; const preds=predictions as P[]
  const avg=rows.length>0?rows.slice(-4).reduce((s,w)=>s+Number(w.totalKg),0)/4:30
  const saved=cd*0.3+md*0.5
  useEffect(()=>{if(!user||rows.length<3)return;setNl(true);aiApi.call({type:'predict_narrative',profile:user,weeklySeries:rows}).then(d=>setNarr(d as string)).catch(()=>{}).finally(()=>setNl(false))},[user?._id,rows.length])
  useEffect(()=>{if(!user||(!cd&&!md))return;const desc=[cd>0&&`cycling ${cd}d/week`,md>0&&`meatless ${md}d/week`].filter(Boolean).join(' and ');aiApi.call({type:'scenario',profile:user,scenario:{description:desc,currentKg:avg,modifiedKg:Math.max(0,avg-saved)}}).then(d=>setScen(d as string)).catch(()=>{})},[cd,md])
  const hl=rows.map(w=>format(parseISO(w.weekStart),'MMM d')); const hd=rows.map(w=>Number(w.totalKg))
  const pl=preds.slice(0,13).map(p=>format(parseISO(p.forecastDate),'MMM d'))
  const fd=hl.length>0?[...new Array(hl.length-1).fill(null),hd[hd.length-1],...preds.slice(0,13).map(p=>Number(p.predictedKg))]:preds.slice(0,13).map(p=>Number(p.predictedKg))
  return (
    <PageContainer>
      <PageHeader title="Prediction" subtitle="90-day forecast + AI scenario analysis"/>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6 mb-5">
        <Card className="col-span-2">
          <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-4">90-day emission forecast</div>
          <div className="h-64">{rows.length>1?<LineChart data={{labels:[...hl,...pl],datasets:[{label:'Actual',data:[...hd,...new Array(pl.length).fill(null)],borderColor:'#16A34A',backgroundColor:'rgba(22,163,74,0.08)',fill:true,tension:0.4,pointRadius:3,borderWidth:2.5},{label:'Forecast',data:fd,borderColor:'#86EFAC',borderDash:[5,4],tension:0.4,pointRadius:2,borderWidth:2,backgroundColor:'transparent'}]}} options={{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom',labels:{font:{family:'DM Sans'},boxWidth:12}}},scales:{x:{grid:{display:false},ticks:{font:{family:'DM Mono',size:10},maxTicksLimit:10}},y:{grid:{color:'rgba(0,0,0,0.04)'},ticks:{font:{family:'DM Mono',size:10},callback:(v:unknown)=>`${v}kg`}}}}}/>:<div className="flex items-center justify-center h-full text-zinc-400 text-sm">Log more activities to generate a forecast.</div>}</div>
        </Card>
        <AICard loading={nl} label="AI · TRAJECTORY">{narr||'Log activities over several weeks to get your AI narrative.'}</AICard>
      </div>
      <Card>
        <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-4">AI scenario: What if you changed…</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div><label className="text-sm text-zinc-600 dark:text-zinc-400 mb-2 block">Cycling days/week: <strong>{cd}</strong></label><input type="range" min={0} max={7} value={cd} onChange={e=>setCd(+e.target.value)} className="w-full accent-emerald-600"/></div>
          <div><label className="text-sm text-zinc-600 dark:text-zinc-400 mb-2 block">Meatless days/week: <strong>{md}</strong></label><input type="range" min={0} max={7} value={md} onChange={e=>setMd(+e.target.value)} className="w-full accent-emerald-600"/></div>
        </div>
        {(cd>0||md>0)&&<div className="mt-4 p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-xl"><div className="text-sm font-medium text-emerald-800 dark:text-emerald-400 mb-1">Saving: −{saved.toFixed(1)} kg/week (−{(saved*52).toFixed(0)} kg/year)</div>{scen&&<p className="text-xs text-emerald-700 dark:text-emerald-500">{scen}</p>}</div>}
      </Card>
    </PageContainer>
  )
}

// ─────────────────────────────────────────────────────────────
// COMPARE (Route Optimizer)
// ─────────────────────────────────────────────────────────────
const REF={car:0.17092,bus:0.08891,train:0.03549,bike:0,walk:0}
const RIC={car:'🚗',bus:'🚌',train:'🚆',bike:'🚲',walk:'🚶'}
const RSP={car:1,bus:1.5,train:1.2,bike:4,walk:12}

const API_URLS: Record<string, string> = {
  car: 'https://router.project-osrm.org/route/v1/driving/',
  bus: 'https://router.project-osrm.org/route/v1/driving/',
  train: 'https://router.project-osrm.org/route/v1/driving/',
  bike: 'https://routing.openstreetmap.de/routed-bike/route/v1/driving/',
  walk: 'https://routing.openstreetmap.de/routed-foot/route/v1/driving/'
}

async function geocode(q:string){const r=await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1&countrycodes=in`,{headers:{'Accept-Language':'en'}});const d=await r.json();return d[0]??null}
async function getRoute(olat:number,olng:number,dlat:number,dlng:number, mode:string='car'){const base=API_URLS[mode]||API_URLS['car'];const r=await fetch(`${base}${olng},${olat};${dlng},${dlat}?overview=full&geometries=geojson`);const d=await r.json();const rt=d.routes?.[0];if(!rt)throw new Error('No route found');return{distance_km:rt.distance/1000,geometry:(rt.geometry.coordinates as[number,number][]).map(([lng,lat])=>[lat,lng] as[number,number])}}

function CityAutocomplete({ label, value, onChange, placeholder }: { label:string, value:string, onChange:(v:string)=>void, placeholder?:string }) {
  const [query, setQuery] = useState(value)
  const [results, setResults] = useState<any[]>([])
  const [open, setOpen] = useState(false)
  
  useEffect(() => { setQuery(value) }, [value])
  
  useEffect(() => {
    if (query.length < 3 || query === value) { setResults([]); return }
    const timer = setTimeout(async () => {
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=15&addressdetails=1&countrycodes=in`, {headers:{'Accept-Language':'en'}})
        const d = await r.json()
        const sorted = d.sort((a:any, b:any) => {
          const score = (x:any) => (x.type==='city'||x.addresstype==='city'?100 : x.type==='town'||x.addresstype==='town'?80 : x.type==='administrative'?50 : 0) + (parseFloat(x.importance)||0)
          return score(b) - score(a)
        })
        const unique = []; const seen = new Set()
        for(const item of sorted) {
          const name = item.name || item.display_name.split(',')[0]
          const state = item.address?.state || item.address?.country || ''
          const text = state ? `${name}, ${state}` : name
          if(!seen.has(text)) { seen.add(text); unique.push(item) }
        }
        setResults(unique.slice(0, 5))
        setOpen(true)
      } catch (e) {}
    }, 400)
    return () => clearTimeout(timer)
  }, [query, value])
  
  return (
    <div className="relative">
      <Input label={label} value={query} onChange={e => {setQuery(e.target.value); setOpen(true)}} placeholder={placeholder} onBlur={() => setTimeout(()=>setOpen(false), 200)} />
      {open && results.length > 0 && (
        <div className="absolute z-10 w-full bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl shadow-lg mt-1 max-h-60 overflow-y-auto">
          {results.map((r, i) => {
            const name = r.name || r.display_name.split(',')[0]
            const state = r.address?.state || r.address?.country || ''
            const text = state ? `${name}, ${state}` : name
            return (
              <div key={i} className="px-4 py-2 hover:bg-emerald-50 dark:hover:bg-zinc-800 cursor-pointer text-sm border-b border-zinc-50 dark:border-zinc-800 last:border-0" onMouseDown={(e)=>{e.preventDefault();onChange(text);setQuery(text);setOpen(false)}}>
                <div className="font-medium text-zinc-800">{name}</div>
                <div className="text-xs text-zinc-500">{state}</div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function ComparePage() {
  const [org,setOrg]=useState(''); const [dst,setDst]=useState('')
  const [result,setResult]=useState<{originCoords:[number,number];destCoords:[number,number];routes:Record<string,{distance_km:number,geometry:[number,number][]}>}|null>(null)
  const [loading,setLoading]=useState(false); const [error,setError]=useState(''); const [sel,setSel]=useState<string|null>(null)
  const {mutate:saveTrip}=useSaveTrip()
  
  const search=async()=>{
    setError('');setLoading(true);setSel(null);
    try{
      const[o,d]=await Promise.all([geocode(org),geocode(dst)]);
      if(!o||!d)throw new Error('Could not geocode locations');
      const routePromises = Object.keys(REF).map(async m => {
        try { return { mode: m, route: await getRoute(+o.lat, +o.lon, +d.lat, +d.lon, m) } }
        catch(e) { return { mode: m, route: null } }
      })
      const routesRes = await Promise.all(routePromises)
      const routesMap = routesRes.reduce((acc, curr) => { if(curr.route) acc[curr.mode] = curr.route; return acc }, {} as Record<string,{distance_km:number,geometry:[number,number][]}>)
      if(Object.keys(routesMap).length===0) throw new Error('No route found between these locations');
      setResult({ originCoords:[+o.lat,+o.lon], destCoords:[+d.lat,+d.lon], routes:routesMap })
    }catch(e:unknown){
      setError(e instanceof Error?e.message:'Route not found')
    }finally{
      setLoading(false)
    }
  }

  const modes=result?Object.keys(REF).map(m=>{
    const rt = result.routes[m] || result.routes['car'] || Object.values(result.routes)[0]
    const dist = rt ? rt.distance_km : 0
    return {
      mode:m,
      kg:Math.round(dist*REF[m as keyof typeof REF]*10000)/10000,
      time:Math.round((dist/30)*RSP[m as keyof typeof RSP]*60),
      hasRoute: !!result.routes[m]
    }
  }).sort((a,b)=>a.kg-b.kg):[]

  const activeMode = sel || (modes[0]?.mode)
  const activeRoute = result ? (result.routes[activeMode] || result.routes['car'] || Object.values(result.routes)[0]) : null

  return (
    <PageContainer>
      <PageHeader title="Route Compare" subtitle="Find the greenest way to travel"/>
      <Card className="mb-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          <CityAutocomplete label="Origin" value={org} onChange={setOrg} placeholder="e.g. Connaught Place, Delhi"/>
          <CityAutocomplete label="Destination" value={dst} onChange={setDst} placeholder="e.g. Sector 18, Noida"/>
          <div className="flex items-end"><Button onClick={search} loading={loading} className="w-full">Compare routes</Button></div>
        </div>
        {error&&<p className="text-sm text-red-600 mt-3 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
      </Card>
      {result&&(
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
          <Card className="p-0 overflow-hidden">
            <MapContainer center={[22, 78]} zoom={4} className="h-full w-full rounded-2xl z-0" zoomControl={false}>
              <TileLayer 
                url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&gl=IN" 
                attribution="&copy; Google Maps"
              />
              {activeRoute && <Polyline positions={activeRoute.geometry} pathOptions={{color: activeMode==='bike'||activeMode==='walk'?'#3B82F6':'#16A34A',weight:4}}/>}
              <Marker position={result.originCoords}/><Marker position={result.destCoords}/>
            </MapContainer>
            <div className="p-3 text-xs text-zinc-500">
              {activeRoute ? `Distance: ${activeRoute.distance_km.toFixed(1)} km` : 'No route'} · via OpenStreetMap + OSRM
            </div>
          </Card>
          <Card>
            <div className="text-sm font-medium text-zinc-700 mb-4">CO₂e by transport mode</div>
            <div className="space-y-3">
              {modes.map(m=>(
                <button key={m.mode} onClick={()=>setSel(m.mode)} className={clsx('w-full flex items-center gap-4 px-4 py-3 rounded-xl border-2 transition-all text-left',activeMode===m.mode?'border-emerald-500 bg-emerald-50':'border-zinc-100 hover:border-emerald-200',m.mode===modes[0]?.mode&&'ring-2 ring-emerald-400 ring-offset-1')}>
                  <span className="text-2xl">{RIC[m.mode as keyof typeof RIC]}</span>
                  <div className="flex-1"><div className="text-sm font-medium capitalize flex items-center gap-2">{m.mode}{m.mode===modes[0]?.mode&&<span className="text-xs bg-emerald-600 text-white px-1.5 py-0.5 rounded">Best ✓</span>}</div><div className="text-xs text-zinc-400">~{m.time} min {!m.hasRoute && '(est)'}</div></div>
                  <div className="text-right"><div className={clsx('text-sm font-semibold font-mono',m.kg===0?'text-emerald-600':'text-zinc-800')}>{m.kg===0?'0 kg':`${m.kg.toFixed(3)} kg`}</div><div className="text-xs text-zinc-400">CO₂e</div></div>
                </button>
              ))}
            </div>
            {activeMode && (
              <div className="flex flex-col sm:flex-row gap-2 mt-4">
                <Button onClick={()=>saveTrip({origin:org,destination:dst,distanceKm:activeRoute?.distance_km||0,mode:activeMode,originLat:result.originCoords[0],originLng:result.originCoords[1],destinationLat:result.destCoords[0],destinationLng:result.destCoords[1]})} className="flex-1" variant="secondary">Save trip (+10 XP)</Button>
                <a 
                  href={`https://www.google.com/maps/dir/?api=1&origin=${result.originCoords[0]},${result.originCoords[1]}&destination=${result.destCoords[0]},${result.destCoords[1]}&travelmode=${{car:'driving',bike:'bicycling',transit:'transit',walk:'walking'}[activeMode]||'driving'}`}
                  target="_blank" 
                  rel="noreferrer" 
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 0C7.58 0 4 3.58 4 8c0 5.25 8 16 8 16s8-10.75 8-16c0-4.42-3.58-8-8-8zm0 11.5c-1.93 0-3.5-1.57-3.5-3.5S10.07 4.5 12 4.5 15.5 6.07 15.5 8 13.93 11.5 12 11.5z"/></svg>
                  Google Maps
                </a>
              </div>
            )}
          </Card>
        </div>
      )}
    </PageContainer>
  )
}

// ─────────────────────────────────────────────────────────────
// PROFILE
// ─────────────────────────────────────────────────────────────
export function ProfilePage() {
  const { user } = useAuthStore()
  const { data:ub=[] } = useUserBadges()
  const { data:ab=[] } = useAllBadges()
  const { data:savedTrips=[] } = useRouteTrips()
  const { data:allTips=[] } = useTips()
  const { mutate:updateProfile, isPending:updating } = useUpdateProfile()
  
  const [tab, setTab] = useState<'badges'|'tips'|'routes'>('badges')
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ displayName: user?.displayName||'', country: user?.country||'IN' })
  
  if (!user) return null
  const earned = new Set((ub as{badgeId:{_id:string}|null}[]).map(u=>u.badgeId?._id))
  const xpMax = (l:number)=>100*Math.pow(l,2)
  const xpPct = Math.min(100,(user.xp/xpMax(user.level))*100)
  const LN = ['Seedling','Sapling','Sprout','Grower','Eco Friend','Eco Ally','Eco Warrior','Green Guardian','Climate Hero']
  const savedTips = (allTips as { _id:string; category:string; title:string; description:string; impact:number; isSaved:boolean }[]).filter(t => t.isSaved)
  
  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    updateProfile(form, { onSuccess:()=>setEditing(false) })
  }

  return (
    <PageContainer>
      <PageHeader title="Profile" subtitle="Your sustainability journey"/>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6">
        <Card className="col-span-1 flex flex-col items-center text-center py-8">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-white text-2xl font-bold mb-4 flex-shrink-0">{user.displayName.slice(0,2).toUpperCase()}</div>
          
          {editing ? (
             <form onSubmit={saveProfile} className="w-full space-y-3 mb-4 text-left">
               <Input label="Display Name" value={form.displayName} onChange={e=>setForm(f=>({...f,displayName:e.target.value}))} required />
               <div>
                 <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">Country</label>
                 <select value={form.country} onChange={e=>setForm(f=>({...f,country:e.target.value}))} className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10">
                   {[['IN','India'],['US','USA'],['GB','UK'],['DE','Germany'],['AU','Australia']].map(([v,l])=><option key={v} value={v}>{l}</option>)}
                 </select>
               </div>
               <div className="flex gap-2 pt-1">
                 <Button type="button" variant="secondary" onClick={()=>setEditing(false)} className="flex-1">Cancel</Button>
                 <Button type="submit" loading={updating} className="flex-1">Save</Button>
               </div>
             </form>
          ) : (
            <>
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">{user.displayName}</h2>
              <p className="text-sm text-zinc-500 mb-2">@{user.username}</p>
              <Button variant="secondary" onClick={()=>{setForm({displayName:user.displayName,country:user.country});setEditing(true)}} className="text-xs py-1 px-3">Edit Profile</Button>
            </>
          )}

          <p className="text-xs text-emerald-600 font-medium mt-4">{LN[user.level-1]??'Legend'}</p>
          <div className="mt-4"><EcoScoreRing score={user.ecoScore} size={100}/></div>
          <div className="mt-4 w-full space-y-2 text-left">
            {([['Level',`${user.level}`],['XP',user.xp.toLocaleString()],['Streak',`${user.currentStreak} days`],['Best streak',`${user.longestStreak} days`],['Country',user.country],['Since',new Date(user.createdAt).getFullYear().toString()]] as[string,string][]).map(([k,v])=>(
              <div key={k} className="flex justify-between text-sm"><span className="text-zinc-500">{k}</span><span className="font-medium text-zinc-800 dark:text-zinc-200">{v}</span></div>
            ))}
          </div>
          <div className="mt-4 w-full"><ProgressBar value={xpPct} label={`${user.xp.toLocaleString()} / ${xpMax(user.level).toLocaleString()} XP`}/></div>
        </Card>
        
        <div className="col-span-2 space-y-4">
          <div className="flex gap-2 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl w-fit">
            {(['badges','tips','routes'] as const).map(t=>(
              <button key={t} onClick={()=>setTab(t)} className={clsx('px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize',tab===t?'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-sm':'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300')}>
                {t}
              </button>
            ))}
          </div>
          
          <Card>
            {tab === 'badges' && (
              <>
                <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-4">Badges ({ub.length}/{ab.length})</div>
                <div className="flex flex-wrap gap-3">
                  {(ab as{_id:string;icon:string;name:string;rarity:string;description:string;hint?:string}[]).map(b=>(
                    <div key={b._id} className={clsx('group relative', earned.has(b._id)?'':'opacity-40 grayscale hover:grayscale-0 hover:opacity-100 transition-all')}>
                      <BadgePill icon={b.icon} label={b.name} rarity={b.rarity}/>
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-zinc-900 dark:bg-zinc-800 text-white text-xs p-2.5 rounded-lg shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-20 text-center">
                        <div className="font-semibold text-emerald-400 mb-1">{b.name}</div>
                        <div className="text-zinc-300">{b.description}</div>
                        {!earned.has(b._id) && <div className="mt-2 pt-2 border-t border-zinc-700 text-emerald-300 font-medium">Hint: {b.hint || 'Keep logging eco-friendly actions to unlock this badge!'}</div>}
                        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-zinc-900 dark:border-t-zinc-800"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
            {tab === 'tips' && (
              <div className="space-y-3">
                <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Saved Eco Tips ({savedTips.length})</div>
                {savedTips.length===0?<div className="text-sm text-zinc-400">No saved tips yet.</div>:
                 savedTips.map(t=>(
                   <div key={t._id} className="p-3 border border-zinc-100 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 dark:border-zinc-700">
                     <div className="font-medium text-zinc-800 dark:text-white text-sm mb-1">{t.title}</div>
                     <div className="text-xs text-zinc-500 mb-2">{t.description}</div>
                     <div className="text-xs font-semibold text-emerald-600">-{t.impact} kg CO₂e / year</div>
                   </div>
                 ))}
              </div>
            )}
            {tab === 'routes' && (
              <div className="space-y-3">
                <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Saved Route Trips ({savedTrips.length})</div>
                {savedTrips.length===0?<div className="text-sm text-zinc-400">No saved routes yet.</div>:
                 (savedTrips as { _id:string; origin:string; destination:string; mode:string; savedKg:number; distanceKm:number; createdAt:string }[]).map(r=>(
                   <div key={r._id} className="flex justify-between items-center p-3 border border-zinc-100 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 dark:border-zinc-700">
                     <div className="min-w-0 pr-2">
                       <div className="font-medium text-zinc-800 dark:text-white text-sm truncate">{r.origin.split(',')[0]} ➔ {r.destination.split(',')[0]}</div>
                       <div className="text-xs text-zinc-500 capitalize mt-0.5">{r.mode} · {r.distanceKm.toFixed(1)} km · {new Date(r.createdAt).toLocaleDateString()}</div>
                     </div>
                     <div className="text-right flex-shrink-0">
                       <div className="text-sm font-semibold text-emerald-600">{r.savedKg>0?`-${r.savedKg.toFixed(1)} kg`:`0 kg`}</div>
                       <div className="text-[10px] text-zinc-400">CO₂e saved</div>
                     </div>
                   </div>
                 ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}

// ─────────────────────────────────────────────────────────────
// CHURN (Admin)
// ─────────────────────────────────────────────────────────────
export function ChurnPage() {
  const { data:scores=[], isLoading } = useChurnScores()
  const bc:Record<string,string>={low:'bg-emerald-100 text-emerald-700',medium:'bg-amber-100 text-amber-700',high:'bg-red-100 text-red-700'}
  type S={_id:string;userId:{displayName:string;username:string}|null;riskBand:string;score:number;reasons:string[]}
  return (
    <PageContainer>
      <PageHeader title="Churn Risk (Admin)" subtitle="Per-user ML-computed engagement risk scores"/>
      {isLoading?<div className="text-center py-20 text-zinc-400">Loading…</div>
       :<Card><div className="divide-y divide-zinc-50">
        {(scores as S[]).map(s=>(
          <div key={s._id} className="flex items-center gap-4 py-3.5 px-2">
            <div className="w-9 h-9 rounded-full bg-zinc-200 flex items-center justify-center text-sm font-medium text-zinc-600">{s.userId?.displayName?.slice(0,2).toUpperCase()??'??'}</div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">{s.userId?.displayName??'Unknown'} <span className="text-zinc-400 font-normal">@{s.userId?.username}</span></div>
              <div className="text-xs text-zinc-400 truncate">{s.reasons?.join(' · ')}</div>
            </div>
            <div className="text-right flex-shrink-0"><div className="text-sm font-mono font-semibold">{s.score}</div><div className="text-xs text-zinc-400">risk score</div></div>
            <span className={clsx('text-xs px-2.5 py-1 rounded-full font-medium capitalize flex-shrink-0',bc[s.riskBand]??'')}>{s.riskBand}</span>
          </div>
        ))}
        {scores.length===0&&<div className="text-center py-12 text-zinc-400 text-sm">No churn data. This page is admin-only.</div>}
      </div></Card>}
    </PageContainer>
  )
}

// ─────────────────────────────────────────────────────────────
// ML MODELS PAGE
// ─────────────────────────────────────────────────────────────
export function MLModelsPage() {
  const { data:healthData } = useQuery({ queryKey:['ml_health'], queryFn:()=>mlApi.health(), refetchInterval:10000 })
  const mlReady = (healthData as {ml_ready?:boolean}|undefined)?.ml_ready ?? false
  const { data:nw }  = useQuery({ queryKey:['ml_nw'],  queryFn:()=>mlApi.nextWeek(),   enabled:mlReady })
  const { data:ch }  = useQuery({ queryKey:['ml_ch'],  queryFn:()=>mlApi.churn(),      enabled:true })
  const { data:eco } = useQuery({ queryKey:['ml_eco'], queryFn:()=>mlApi.ecoScore(),   enabled:true })
  const { data:an }  = useQuery({ queryKey:['ml_an'],  queryFn:()=>mlApi.anomaly(),    enabled:true })
  const { data:fc }  = useQuery({ queryKey:['ml_fc'],  queryFn:()=>mlApi.forecast(8),  enabled:mlReady })

  type NW={predicted_kg:number;lower_bound:number;upper_bound:number;trend_direction:string;trend_pct:number;confidence:string}
  type CH={risk_band:string;risk_score:number;probabilities:Record<string,number>;top_risk_factors:string[]}
  type EC={eco_score:number;grade:string;percentile_estimate:number;breakdown:Record<string,number>}
  type AN={spike_category:string;confidence:number;all_ratios:Record<string,number>;is_anomalous:boolean;recommendation:string}
  type FC={week:number;predicted_kg:number;lower_bound:number;upper_bound:number}

  const nextWeek = nw as NW|null|undefined
  const churn    = ch as CH|null|undefined
  const ecoScore = eco as EC|null|undefined
  const anomaly  = an as AN|null|undefined
  const forecast = (fc as FC[]|null|undefined) ?? []

  const BC:Record<string,string>={low:'bg-emerald-100 text-emerald-700',medium:'bg-amber-100 text-amber-700',high:'bg-red-100 text-red-700'}
  const GC:Record<string,string>={A:'text-emerald-600',B:'text-emerald-500',C:'text-amber-500',D:'text-orange-500',F:'text-red-600'}

  const MODEL_INFO = [
    { name:'Emission Predictor', algo:'Gradient Boosting Regressor', desc:'Predicts next week\'s CO₂e from 8-week history + streak/level features', features:16, metric:'MAE ~2.1 kg · R² ~0.87', color:'bg-emerald-50' },
    { name:'Churn Classifier',   algo:'Random Forest (3-class)',     desc:'Classifies user engagement risk into low / medium / high bands', features:8, metric:'Accuracy ~88%', color:'bg-red-50' },
    { name:'Eco Score Regressor',algo:'Gradient Boosting Regressor', desc:'Predicts 0–100 eco score from emissions + behavioural signals', features:11, metric:'MAE ~2.8 pts · R² ~0.95', color:'bg-blue-50' },
    { name:'Category Anomaly',   algo:'Random Forest (5-class)',     desc:'Detects which emission category spiked vs personal baseline', features:15, metric:'Accuracy ~96%', color:'bg-amber-50' },
  ]

  return (
    <PageContainer>
      <PageHeader title="ML Models" subtitle="4 real scikit-learn models serving live predictions"/>

      {/* Service status */}
      <Card className="mb-5 flex items-center gap-4">
        <div className={clsx('w-3 h-3 rounded-full flex-shrink-0', mlReady?'bg-emerald-500 animate-pulse':'bg-red-400')}/>
        <div className="flex-1">
          <div className="text-sm font-medium text-zinc-900 flex items-center gap-2">
            <Brain className="w-4 h-4 text-purple-500"/> ML Microservice (FastAPI) — {mlReady?'Online ✓':'Offline'}
          </div>
          <div className="text-xs text-zinc-500">
            {mlReady?'All 4 models loaded and serving predictions at localhost:8000':'Run: cd ml && python generate_data.py && python train_models.py && python app.py'}
          </div>
        </div>
        {mlReady?<CheckOk className="w-5 h-5 text-emerald-500"/>:<XBad className="w-5 h-5 text-red-500"/>}
      </Card>

      {/* Model info cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 mb-6">
        {MODEL_INFO.map(m=>(
          <div key={m.name} className={clsx('rounded-2xl border border-zinc-100 p-5', m.color)}>
            <h3 className="font-semibold text-zinc-900 text-sm mb-1">{m.name}</h3>
            <div className="text-xs text-emerald-600 font-medium mb-2">{m.algo}</div>
            <p className="text-xs text-zinc-500 mb-3">{m.desc}</p>
            <div className="flex gap-4 text-xs text-zinc-400">
              <span>{m.features} features</span>
              <span>5,000 training samples</span>
              <span className="text-emerald-600 font-medium">{m.metric}</span>
            </div>
          </div>
        ))}
      </div>

      {!mlReady&&(
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 mb-5">
          <h3 className="font-semibold text-amber-800 mb-2">Start the ML service</h3>
          <pre className="text-xs text-amber-700 bg-amber-100 p-3 rounded-xl overflow-x-auto">{`cd ml
pip install -r requirements.txt
python generate_data.py   # generate 5,000 training samples
python train_models.py    # train all 4 models
python app.py             # start FastAPI on :8000`}</pre>
        </div>
      )}

      {/* Live predictions */}
      <h2 className="text-base font-semibold text-zinc-800 mb-4">Live predictions for your account</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6 mb-5">
        <Card>
          <div className="text-sm font-medium text-zinc-700 mb-3 flex items-center gap-2"><Brain className="w-4 h-4 text-emerald-600"/> Next week forecast</div>
          {nextWeek?(
            <>
              <div className="text-3xl font-semibold font-mono text-zinc-900">{nextWeek.predicted_kg.toFixed(1)}</div>
              <div className="text-sm text-zinc-400 mb-2">kg CO₂e predicted</div>
              <div className="text-xs text-zinc-500 mb-1">Range: {nextWeek.lower_bound.toFixed(1)}–{nextWeek.upper_bound.toFixed(1)} kg</div>
              <div className={clsx('text-xs font-medium',nextWeek.trend_direction==='improving'?'text-emerald-600':nextWeek.trend_direction==='worsening'?'text-red-600':'text-zinc-500')}>
                {nextWeek.trend_direction==='improving'?'↓':nextWeek.trend_direction==='worsening'?'↑':'→'} {nextWeek.trend_pct>0?'+':''}{nextWeek.trend_pct}% trend · {nextWeek.confidence} confidence
              </div>
            </>
          ):<div className="text-sm text-zinc-400">Need 2+ weeks of data</div>}
        </Card>

        <Card>
          <div className="text-sm font-medium text-zinc-700 mb-3">ML Eco Score</div>
          {ecoScore?(
            <>
              <div className="flex items-baseline gap-2 mb-1">
                <div className="text-3xl font-semibold font-mono text-zinc-900">{ecoScore.eco_score.toFixed(1)}</div>
                <div className={clsx('text-2xl font-bold',GC[ecoScore.grade]??'text-zinc-600')}>{ecoScore.grade}</div>
              </div>
              <div className="text-xs text-zinc-400 mb-3">Top {Math.round(100-ecoScore.percentile_estimate)}% estimated</div>
              <div className="space-y-1">
                {Object.entries(ecoScore.breakdown).map(([k,v])=>(
                  <div key={k} className="flex justify-between text-xs">
                    <span className="text-zinc-500 capitalize">{k.replace(/_/g,' ')}</span>
                    <span className={clsx('font-mono font-medium',Number(v)>=0?'text-emerald-600':'text-red-500')}>{Number(v)>=0?'+':''}{Number(v).toFixed(1)}</span>
                  </div>
                ))}
              </div>
            </>
          ):<div className="text-sm text-zinc-400">Loading…</div>}
        </Card>

        <Card>
          <div className="text-sm font-medium text-zinc-700 mb-3">Churn Risk (RF Classifier)</div>
          {churn?(
            <>
              <div className="flex items-center gap-2 mb-3">
                <span className={clsx('px-3 py-1 rounded-full text-sm font-semibold capitalize',BC[churn.risk_band]??'')}>{churn.risk_band} risk</span>
                <span className="text-xl font-mono font-semibold text-zinc-700">{churn.risk_score.toFixed(0)}/100</span>
              </div>
              <div className="h-2 bg-zinc-100 rounded-full overflow-hidden mb-3">
                <div className="h-full rounded-full bg-gradient-to-r from-green-400 via-amber-400 to-red-500" style={{width:`${churn.risk_score}%`}}/>
              </div>
              <div className="space-y-1">
                {churn.top_risk_factors.map((f,i)=><div key={i} className="text-xs text-zinc-500 flex items-start gap-1"><span className="text-amber-400 mt-0.5">•</span>{f}</div>)}
              </div>
              <div className="mt-2 text-xs text-zinc-400">P(low)={( churn.probabilities.low*100).toFixed(0)}% · P(med)={(churn.probabilities.medium*100).toFixed(0)}% · P(high)={(churn.probabilities.high*100).toFixed(0)}%</div>
            </>
          ):<div className="text-sm text-zinc-400">Loading…</div>}
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
        <Card>
          <div className="text-sm font-medium text-zinc-700 mb-4">Category Anomaly Detector (RF)</div>
          {anomaly?(
            <>
              <div className="flex items-center gap-3 mb-3">
                <div className={clsx('px-3 py-1 rounded-full text-sm font-medium capitalize',anomaly.is_anomalous?'bg-red-100 text-red-700':'bg-emerald-100 text-emerald-700')}>
                  {anomaly.is_anomalous?`⚠️ ${anomaly.spike_category} spike`:'✓ All normal'}
                </div>
                <span className="text-xs text-zinc-400">{(anomaly.confidence*100).toFixed(0)}% confidence</span>
              </div>
              <div className="space-y-2">
                {Object.entries(anomaly.all_ratios).map(([cat,ratio])=>(
                  <div key={cat} className="flex items-center gap-3">
                    <span className="text-xs text-zinc-600 capitalize w-20">{cat}</span>
                    <div className="flex-1 h-2 bg-zinc-100 rounded-full overflow-hidden">
                      <div className={clsx('h-full rounded-full',Number(ratio)>1.5?'bg-red-400':Number(ratio)>1.2?'bg-amber-400':'bg-emerald-400')} style={{width:`${Math.min(100,Number(ratio)*50)}%`}}/>
                    </div>
                    <span className="text-xs font-mono text-zinc-500 w-8">{Number(ratio).toFixed(1)}×</span>
                  </div>
                ))}
              </div>
              {anomaly.is_anomalous&&<p className="text-xs text-amber-700 mt-3 bg-amber-50 p-2 rounded-lg">{anomaly.recommendation}</p>}
            </>
          ):<div className="text-sm text-zinc-400">Need 2+ logged activities</div>}
        </Card>

        <Card>
          <div className="text-sm font-medium text-zinc-700 mb-4">8-week GBM forecast</div>
          {forecast.length>0?(
            <div className="space-y-2">
              {forecast.map(f=>(
                <div key={f.week} className="flex items-center gap-3">
                  <span className="text-xs text-zinc-400 w-12">Week {f.week}</span>
                  <div className="flex-1 h-2 bg-zinc-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-green-500 to-green-400" style={{width:`${Math.min(100,(f.predicted_kg/50)*100)}%`}}/>
                  </div>
                  <span className="text-xs font-mono text-zinc-700 w-16 text-right">{f.predicted_kg.toFixed(1)} kg</span>
                  <span className="text-xs text-zinc-300 w-24 text-right">{f.lower_bound.toFixed(1)}–{f.upper_bound.toFixed(1)}</span>
                </div>
              ))}
            </div>
          ):<div className="text-sm text-zinc-400">Need 2+ weeks of data for ML forecast.</div>}
        </Card>
      </div>
    </PageContainer>
  )
}
