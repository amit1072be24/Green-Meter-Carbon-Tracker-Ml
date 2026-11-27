import { useState } from 'react'
import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom'
import { LayoutDashboard, Calculator, Target, TrendingUp, MapPin, Trophy, Lightbulb, History, BarChart3, User, Flame, LogOut, ChevronRight, Brain, Menu, X } from 'lucide-react'
import { useAuthStore } from '@/lib/store'
import { ProgressBar } from '@/components/ui'
import { ThemeToggle } from '@/components/ThemeToggle'
import { clsx } from 'clsx'
import { useQuery } from '@tanstack/react-query'
import { mlApi } from '@/lib/api'

const NAV = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/calculator', icon: Calculator, label: 'Calculator' },
  { to: '/goals', icon: Target, label: 'Goals' },
  { to: '/prediction', icon: TrendingUp, label: 'Prediction' },
  { to: '/compare', icon: MapPin, label: 'Route Compare' },
  { to: '/leaderboard', icon: Trophy, label: 'Leaderboard' },
  { to: '/tips', icon: Lightbulb, label: 'Tips' },
  { to: '/history', icon: History, label: 'History' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/profile', icon: User, label: 'Profile' },
  { to: '/ml', icon: Brain, label: 'ML Models' },
]

const LEVEL_NAMES = ['Seedling', 'Sapling', 'Sprout', 'Grower', 'Eco Friend', 'Eco Ally', 'Eco Warrior', 'Green Guardian', 'Climate Hero']

function ChurnNotifier() {
  const { user } = useAuthStore()
  const { data } = useQuery({ queryKey:['ml_churn_user'], queryFn:()=>mlApi.churn(), enabled:!!user, staleTime: Infinity })
  const [dismissed, setDismissed] = useState(false)
  
  if (!data || dismissed || data.risk_band === 'low') return null
  
  return (
    <div className="fixed bottom-4 right-4 z-50 bg-white dark:bg-zinc-900 border border-amber-200 dark:border-amber-900/50 rounded-xl shadow-2xl p-4 max-w-sm animate-in slide-in-from-bottom-5">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2 text-amber-600 dark:text-amber-500 font-semibold">
          <Brain className="w-5 h-5"/>
          We miss you, {user?.displayName.split(' ')[0]}!
        </div>
        <button onClick={()=>setDismissed(true)} className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"><X className="w-4 h-4"/></button>
      </div>
      <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3">
        Ready to crush your goals? Log a new trip today and earn an extra 50 XP to maintain your streak!
      </p>
      <Link to="/calculator" onClick={()=>setDismissed(true)} className="block text-center w-full bg-amber-500 hover:bg-amber-600 text-white font-medium rounded-lg px-4 py-2 text-sm transition-colors">
        Log a trip now
      </Link>
    </div>
  )
}

export function AppLayout() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const xpMax = (l: number) => 100 * Math.pow(l, 2)
  const xpPct = user ? Math.min(100, (user.xp / xpMax(user.level)) * 100) : 0

  const SidebarContent = () => (
    <>
      {/* Logo */}
      <div className="px-5 py-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5" onClick={() => setMobileMenuOpen(false)}>
          <div className="w-8 h-8 bg-zinc-900 dark:bg-white rounded-lg flex items-center justify-center flex-shrink-0 text-white dark:text-black font-bold text-sm shadow-sm">🌿</div>
          <span className="font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight">GreenMeter</span>
        </Link>
        <div className="md:hidden">
          <button onClick={() => setMobileMenuOpen(false)} className="p-2 -mr-2 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Profile */}
      {user && (
        <div className="px-5 py-5 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-700 dark:text-zinc-300 text-sm font-semibold flex-shrink-0 shadow-sm">
              {user.displayName.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">{user.displayName}</div>
              <div className="text-xs text-zinc-500 mt-0.5">Lv {user.level} · {LEVEL_NAMES[user.level - 1] ?? 'Legend'}</div>
            </div>
            {user.currentStreak > 0 && (
              <div className="flex items-center gap-1 text-orange-500 flex-shrink-0 bg-orange-50 dark:bg-orange-950/30 px-2 py-1 rounded-md border border-orange-100 dark:border-orange-900/50">
                <Flame className="w-3.5 h-3.5" />
                <span className="text-xs font-semibold">{user.currentStreak}</span>
              </div>
            )}
          </div>
          <ProgressBar value={xpPct} size="sm" label={`${user.xp.toLocaleString()} XP`} />
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} onClick={() => setMobileMenuOpen(false)} className={({ isActive }) => clsx(
            'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all group',
            isActive ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-medium' : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 hover:text-zinc-900 dark:hover:text-zinc-200'
          )}>
            {({ isActive }) => (
              <>
                <Icon className={clsx('w-4 h-4 flex-shrink-0', isActive ? 'text-zinc-900 dark:text-zinc-100' : 'text-zinc-400 group-hover:text-zinc-600 dark:group-hover:text-zinc-300')} />
                {label}
                {isActive && <ChevronRight className="w-3 h-3 ml-auto opacity-50" />}
              </>
            )}
          </NavLink>
        ))}
        {user?.role === 'admin' && (
          <NavLink to="/churn" onClick={() => setMobileMenuOpen(false)} className={({ isActive }) => clsx('flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all mt-4', isActive ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400' : 'text-zinc-500 hover:bg-red-50 dark:hover:bg-red-900/10 hover:text-red-600 dark:hover:text-red-400')}>
            <BarChart3 className="w-4 h-4" /> Churn (Admin)
          </NavLink>
        )}
      </nav>

      {/* Footer */}
      {user && (
        <div className="px-5 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-xs font-medium text-zinc-500">Eco Score</div>
              <div className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 font-mono mt-0.5">{Math.round(user.ecoScore)}/100</div>
            </div>
            <svg viewBox="0 0 48 48" className="w-12 h-12">
              <circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" className="text-zinc-200 dark:text-zinc-800" strokeWidth="4" />
              <circle cx="24" cy="24" r="18" fill="none" stroke="#10B981" strokeWidth="4" strokeDasharray={`${(user.ecoScore / 100) * 113} 113`} strokeLinecap="round" transform="rotate(-90 24 24)" />
            </svg>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle className="flex-1" />
            <button onClick={() => { logout(); navigate('/') }} className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all border border-transparent hover:border-red-100 dark:hover:border-red-900/50">
              <LogOut className="w-3.5 h-3.5" /> Sign out
            </button>
          </div>
        </div>
      )}
    </>
  )

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-black transition-colors font-sans selection:bg-emerald-200 dark:selection:bg-emerald-900/50 selection:text-emerald-900 dark:selection:text-emerald-100">
      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between px-4 z-40">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-6 h-6 bg-zinc-900 dark:bg-white rounded-md flex items-center justify-center text-white dark:text-black font-bold text-[10px]">🌿</div>
          <span className="font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight">GreenMeter</span>
        </Link>
        <button onClick={() => setMobileMenuOpen(true)} className="p-2 -mr-2 text-zinc-600 dark:text-zinc-400">
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 md:hidden backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)}>
          <div className="absolute top-0 left-0 bottom-0 w-72 bg-white dark:bg-zinc-900 flex flex-col shadow-2xl" onClick={e => e.stopPropagation()}>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-shrink-0 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 flex-col sticky top-0 h-screen transition-colors">
        <SidebarContent />
      </aside>
      
      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-x-hidden pt-14 md:pt-0">
        <Outlet />
      </main>
      <ChurnNotifier />
    </div>
  )
}
