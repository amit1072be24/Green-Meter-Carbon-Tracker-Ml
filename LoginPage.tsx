import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Leaf, Eye, EyeOff } from 'lucide-react'
import { useAuthStore } from '@/lib/store'
import { Button, Input } from '@/components/ui'

function Shell({ children, title, sub }: { children: React.ReactNode; title: string; sub: string }) {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center"><Leaf className="w-5 h-5 text-white" /></div>
            <span className="font-semibold text-emerald-900 text-lg">GreenMeter</span>
          </Link>
          <h1 className="text-2xl font-semibold text-zinc-900">{title}</h1>
          <p className="text-sm text-zinc-500 mt-1">{sub}</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-8 shadow-sm">{children}</div>
      </div>
    </div>
  )
}

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const { login, loading } = useAuthStore()
  const navigate = useNavigate()

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    const { error } = await login(email, password)
    if (error) setError(error); else navigate('/dashboard')
  }

  return (
    <Shell title="Welcome back" sub="Sign in to your GreenMeter account">
      <form onSubmit={onSubmit} className="space-y-4">
        <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Password</label>
          <div className="relative">
            <input type={show?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 pr-10" placeholder="••••••••" required />
            <button type="button" onClick={()=>setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400">{show?<EyeOff className="w-4 h-4"/>:<Eye className="w-4 h-4"/>}</button>
          </div>
        </div>
        {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
        <Button type="submit" loading={loading} className="w-full">Sign in</Button>
      </form>
      <p className="text-center text-sm text-zinc-500 mt-5">No account? <Link to="/register" className="text-emerald-600 font-medium hover:underline">Create one free</Link></p>
    </Shell>
  )
}

export function RegisterPage() {
  const [form, setForm] = useState({ email:'', password:'', username:'', displayName:'', country:'IN' })
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const { register, loading } = useAuthStore()
  const navigate = useNavigate()
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement>) => setForm(f=>({...f,[k]:e.target.value}))

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    if (form.password.length < 8) return setError('Password must be at least 8 characters')
    if (!/^[a-z0-9_]+$/.test(form.username)) return setError('Username: lowercase letters, numbers, underscores only')
    const { error } = await register(form)
    if (error) setError(error); else navigate('/dashboard')
  }

  return (
    <Shell title="Create your account" sub="Start tracking your carbon footprint for free">
      <form onSubmit={onSubmit} className="space-y-4">
        <Input label="Display name" value={form.displayName} onChange={set('displayName')} placeholder="Your name" required />
        <Input label="Username" value={form.username} onChange={set('username')} placeholder="e.g. arjun_singh" required />
        <Input label="Email" type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" required />
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Country</label>
          <select value={form.country} onChange={set('country')} className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white">
            {[['IN','🇮🇳 India'],['US','🇺🇸 United States'],['GB','🇬🇧 United Kingdom'],['DE','🇩🇪 Germany'],['AU','🇦🇺 Australia'],['CA','🇨🇦 Canada'],['FR','🇫🇷 France'],['JP','🇯🇵 Japan'],['SG','🇸🇬 Singapore']].map(([v,l])=><option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Password</label>
          <div className="relative">
            <input type={show?'text':'password'} value={form.password} onChange={set('password')} className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 pr-10" placeholder="Min. 8 characters" required />
            <button type="button" onClick={()=>setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400">{show?<EyeOff className="w-4 h-4"/>:<Eye className="w-4 h-4"/>}</button>
          </div>
        </div>
        {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
        <Button type="submit" loading={loading} className="w-full">Create account</Button>
      </form>
      <p className="text-center text-sm text-zinc-500 mt-5">Already have an account? <Link to="/login" className="text-emerald-600 font-medium hover:underline">Sign in</Link></p>
    </Shell>
  )
}
