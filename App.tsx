import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from './lib/store'
import { AppLayout } from './components/layout/AppLayout'
import { HomePage }      from './pages/HomePage'
import { AboutPage }     from './pages/AboutPage'
import { LoginPage }     from './pages/LoginPage'
import { RegisterPage }  from './pages/RegisterPage'
import { DashboardPage } from './pages/DashboardPage'
import { CalculatorPage }  from './pages/CalculatorPage'
import { ResultsPage }     from './pages/ResultsPage'
import { GoalsPage }       from './pages/GoalsPage'
import { PredictionPage }  from './pages/PredictionPage'
import { ComparePage }     from './pages/ComparePage'
import { LeaderboardPage } from './pages/LeaderboardPage'
import { TipsPage }        from './pages/TipsPage'
import { HistoryPage }     from './pages/HistoryPage'
import { AnalyticsPage }   from './pages/AnalyticsPage'
import { ProfilePage }     from './pages/ProfilePage'
import { ChurnPage }       from './pages/ChurnPage'
import { MLModelsPage }    from './pages/MLModelsPage'

const qc = new QueryClient({ defaultOptions:{ queries:{ retry:1, staleTime:2*60*1000 } } })

function RequireAuth() {
  const { user, initialized } = useAuthStore()
  if (!initialized) return null
  return user ? <Outlet /> : <Navigate to="/login" replace />
}
function RedirectIfAuthed({ children }: { children: React.ReactNode }) {
  return useAuthStore(s=>s.user) ? <Navigate to="/dashboard" replace /> : <>{children}</>
}
function AppInit({ children }: { children: React.ReactNode }) {
  const { initialize, initialized } = useAuthStore()
  useEffect(() => { initialize() }, [initialize])
  if (!initialized) return (
    <div className="min-h-screen flex items-center justify-center bg-green-50">
      <div className="flex flex-col items-center gap-3">
        <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center animate-pulse text-2xl">🌿</div>
        <p className="text-sm text-green-700 font-medium">Loading GreenMeter…</p>
      </div>
    </div>
  )
  return <>{children}</>
}

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <AppInit>
        <BrowserRouter>
          <Routes>
            <Route path="/"        element={<HomePage />} />
            <Route path="/about"   element={<AboutPage />} />
            <Route path="/login"   element={<RedirectIfAuthed><LoginPage /></RedirectIfAuthed>} />
            <Route path="/register" element={<RedirectIfAuthed><RegisterPage /></RedirectIfAuthed>} />
            <Route element={<RequireAuth />}>
              <Route element={<AppLayout />}>
                <Route path="/dashboard"   element={<DashboardPage />} />
                <Route path="/calculator"  element={<CalculatorPage />} />
                <Route path="/results"     element={<ResultsPage />} />
                <Route path="/goals"       element={<GoalsPage />} />
                <Route path="/prediction"  element={<PredictionPage />} />
                <Route path="/compare"     element={<ComparePage />} />
                <Route path="/leaderboard" element={<LeaderboardPage />} />
                <Route path="/tips"        element={<TipsPage />} />
                <Route path="/history"     element={<HistoryPage />} />
                <Route path="/analytics"   element={<AnalyticsPage />} />
                <Route path="/profile"     element={<ProfilePage />} />
                <Route path="/ml"          element={<MLModelsPage />} />
                <Route path="/churn"       element={<ChurnPage />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster position="top-right" toastOptions={{ style:{ fontFamily:'DM Sans,sans-serif', fontSize:'14px', borderRadius:'12px' }, success:{ iconTheme:{ primary:'#16A34A', secondary:'#fff' } } }} />
      </AppInit>
    </QueryClientProvider>
  )
}
