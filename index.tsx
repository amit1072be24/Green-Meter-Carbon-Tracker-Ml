import { clsx } from 'clsx'
import { Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'

export const CATEGORY_COLORS: Record<string,string> = { transport:'#10B981', energy:'#3B82F6', diet:'#F59E0B', shopping:'#8B5CF6', waste:'#EF4444', general:'#71717A' }
export const CATEGORY_ICONS:  Record<string,string> = { transport:'🚗', energy:'⚡', diet:'🥗', shopping:'🛍️', waste:'♻️', general:'🌿' }

export function PageContainer({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx('p-4 md:p-8 max-w-6xl mx-auto', className)}>{children}</div>
}
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between mb-8">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx('bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-sm transition-colors', className)}>{children}</div>
}
export function Button({ children, onClick, variant='primary', size='md', loading, disabled, className, type='button' }: {
  children: ReactNode; onClick?: () => void; variant?: 'primary'|'secondary'|'ghost'|'danger'
  size?: 'sm'|'md'|'lg'; loading?: boolean; disabled?: boolean; className?: string; type?: 'button'|'submit'
}) {
  const base = 'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 dark:focus-visible:ring-offset-black'
  const variants = { 
    primary: 'bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:hover:bg-white dark:text-zinc-900 shadow-sm', 
    secondary: 'bg-white hover:bg-zinc-50 text-zinc-800 border border-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700 shadow-sm', 
    ghost: 'hover:bg-zinc-100 text-zinc-600 dark:hover:bg-zinc-800 dark:text-zinc-300', 
    danger: 'bg-red-500 hover:bg-red-600 text-white shadow-sm' 
  }
  const sizes = { sm:'px-3 py-1.5 text-xs', md:'px-4 py-2 text-sm', lg:'px-6 py-2.5 text-base' }
  return <button type={type} onClick={onClick} disabled={disabled||loading} className={clsx(base, variants[variant], sizes[size], className)}>{loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}{children}</button>
}
export function Input({ label, error, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }) {
  return (
    <div>
      {label && <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">{label}</label>}
      <input {...props} className={clsx('w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-white/10 transition-all bg-white dark:bg-zinc-900 dark:text-white shadow-sm placeholder-zinc-400 dark:placeholder-zinc-600', error?'border-red-300 focus:border-red-500':'border-zinc-200 dark:border-zinc-700 focus:border-zinc-300 dark:focus:border-zinc-600', props.className)} />
      {error && <p className="text-xs text-red-600 mt-1.5">{error}</p>}
    </div>
  )
}
export function Select({ label, error, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string }) {
  return (
    <div>
      {label && <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">{label}</label>}
      <select {...props} className={clsx('w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-white/10 transition-all bg-white dark:bg-zinc-900 dark:text-white shadow-sm', error?'border-red-300':'border-zinc-200 dark:border-zinc-700', props.className)}>{children}</select>
      {error && <p className="text-xs text-red-600 mt-1.5">{error}</p>}
    </div>
  )
}
export function ProgressBar({ value, max=100, label, size='md' }: { value: number; max?: number; label?: string; size?: 'sm'|'md' }) {
  const pct = Math.min(100, Math.max(0, (value/max)*100))
  return (
    <div>
      {label && <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5 flex justify-between"><span>{label.split(' ')[0]}</span><span>{label.split(' ').slice(1).join(' ')}</span></div>}
      <div className={clsx('bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden', size==='sm'?'h-1.5':'h-2')}>
        <div className="h-full rounded-full bg-emerald-500 transition-all duration-700" style={{ width:`${pct}%` }} />
      </div>
    </div>
  )
}
export function EcoScoreRing({ score, size=120 }: { score: number; size?: number }) {
  const r=size*0.4, circ=2*Math.PI*r, dash=(score/100)*circ, cx=size/2
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cx} r={r} fill="none" stroke="currentColor" className="text-zinc-100 dark:text-zinc-800" strokeWidth={size*0.065} />
      <circle cx={cx} cy={cx} r={r} fill="none" stroke="url(#ecog)" strokeWidth={size*0.065} strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" transform={`rotate(-90 ${cx} ${cx})`} />
      <defs><linearGradient id="ecog" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#34d399"/><stop offset="100%" stopColor="#059669"/></linearGradient></defs>
      <text x={cx} y={cx+size*0.09} textAnchor="middle" fontSize={size*0.22} fontWeight="600" fill="currentColor" className="text-zinc-900 dark:text-white" fontFamily="JetBrains Mono, monospace">{Math.round(score)}</text>
      <text x={cx} y={cx+size*0.09+size*0.11} textAnchor="middle" fontSize={size*0.1} fill="currentColor" className="text-zinc-400" fontFamily="Inter, sans-serif">/ 100</text>
    </svg>
  )
}
export function AICard({ children, loading, label='AI Coach' }: { children?: ReactNode; loading?: boolean; label?: string }) {
  return (
    <div className="bg-zinc-900 dark:bg-zinc-950 border border-zinc-800 rounded-xl p-6 text-white relative overflow-hidden shadow-md">
      <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500 rounded-full opacity-10 blur-3xl translate-x-8 -translate-y-8" />
      <div className="relative z-10">
        <div className="inline-flex items-center gap-1.5 bg-zinc-800/50 border border-zinc-700/50 rounded-lg px-2.5 py-1 text-xs font-medium mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          ✦ AI · {label}
        </div>
        {loading
          ? <div className="flex gap-1.5 py-2">{[0,1,2].map(i=><div key={i} className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce" style={{animationDelay:`${i*0.15}s`}}/>)}</div>
          : <div className="text-sm text-zinc-300 leading-relaxed font-light">{children}</div>}
      </div>
    </div>
  )
}
export function StatCard({ label, value, unit, change, changeDir, icon }: { label:string; value:string|number; unit?:string; change?:string; changeDir?:'up'|'down'; icon?:ReactNode }) {
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between">
        {icon && <div className="w-9 h-9 rounded-lg bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-zinc-900 dark:text-zinc-100 border border-zinc-100 dark:border-zinc-700">{icon}</div>}
        {change && <span className={clsx('text-xs font-medium px-2 py-1 rounded-md border', changeDir==='down'?'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/50':'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-red-100 dark:border-red-900/50')}>{changeDir==='down'?'↓':'↑'} {change}</span>}
      </div>
      <div className="mt-2">
        <div className="text-2xl md:text-3xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight font-mono">{value}{unit && <span className="text-base font-sans font-normal text-zinc-400 dark:text-zinc-500 ml-1">{unit}</span>}</div>
        <div className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-1">{label}</div>
      </div>
    </Card>
  )
}
export function BadgePill({ icon, label, rarity }: { icon:string; label:string; rarity?:string }) {
  const styles: Record<string,string> = { common:'bg-zinc-100 text-zinc-800 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700', rare:'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800', epic:'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800', legendary:'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800' }
  return <span className={clsx('inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium border', styles[rarity??'common'])}><span>{icon}</span>{label}</span>
}
export function EmptyState({ icon, title, description, action }: { icon?:string; title:string; description?:string; action?:ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center px-4 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800">
      {icon && <div className="text-4xl mb-4 grayscale opacity-80">{icon}</div>}
      <div className="text-base font-medium text-zinc-900 dark:text-zinc-100">{title}</div>
      {description && <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1.5 max-w-sm">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
export function Spinner() { return <Loader2 className="w-5 h-5 animate-spin text-zinc-900 dark:text-white" /> }
