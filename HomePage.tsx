import { Link } from 'react-router-dom'
import { Leaf, TrendingDown, Users, Zap, ArrowRight, Globe, Brain } from 'lucide-react'
import { useAuthStore } from '@/lib/store'
import { ThemeToggle } from '@/components/ThemeToggle'
import { motion } from 'framer-motion'

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6 } }
}

export function HomePage() {
  const { user } = useAuthStore()

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 transition-colors">
      <header className="flex items-center justify-between px-6 py-4 border-b border-emerald-100 dark:border-zinc-800 sticky top-0 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-sm z-50">
        <Link to="/" className="flex items-center gap-2">
          <img src="/GMICON.jpeg" className="w-8 h-8 rounded-xl object-cover" alt="GreenMeter Logo" />
          <span className="font-semibold text-emerald-900 dark:text-zinc-100 tracking-tight">GreenMeter</span>
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-sm text-zinc-600 dark:text-zinc-300">
          <Link to="/about" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">How it works</Link>
        </nav>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          {user ? (
            <Link to="/dashboard" className="btn-primary text-sm">Go to Dashboard →</Link>
          ) : (
            <>
              <Link to="/login" className="text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:text-emerald-700 dark:hover:text-emerald-400 px-3 py-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-zinc-800 transition-all">Sign in</Link>
              <Link to="/register" className="btn-primary text-sm">Get started free →</Link>
            </>
          )}
        </div>
      </header>

      <motion.section initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-50px" }} variants={fadeUp} className="px-6 pt-20 pb-24 max-w-5xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800/50 rounded-full px-4 py-1.5 text-sm text-blue-700 dark:text-blue-300 font-medium mb-6">
          <Brain className="w-3.5 h-3.5" /> AI + scikit-learn ML models
        </div>
        <h1 className="text-5xl md:text-6xl font-semibold text-zinc-900 dark:text-white tracking-tight leading-tight mb-6">
          Know your carbon<br /><span className="text-emerald-600 dark:text-emerald-400">footprint in 60 seconds.</span>
        </h1>
        <p className="text-xl text-zinc-500 dark:text-zinc-400 max-w-2xl mx-auto mb-10 font-light">
          GreenMeter turns daily habits into actionable insights. AI coaching, real ML predictions, streak gamification, and route optimization.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to={user ? "/calculator" : "/register"} className="btn-primary text-base px-8 py-3.5 flex items-center gap-2 justify-center">Calculate my footprint <ArrowRight className="w-4 h-4" /></Link>
          <Link to="/about" className="btn-secondary text-base px-8 py-3.5">See how it works</Link>
        </div>
      </motion.section>

      <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} transition={{ duration: 1 }} viewport={{ once: true }} className="bg-emerald-600 dark:bg-emerald-900 py-5">
        <div className="flex gap-12 justify-center flex-wrap px-6">
          {[['AI eco-coach', 'Personalized analysis'], ['4 ML models', 'scikit-learn'], ['DEFRA emission factors', 'Accurate data'], ['OpenStreetMap + OSRM', 'Free routing']].map(([v, l]) => (
            <div key={l} className="text-center text-white"><div className="text-sm font-semibold">{v}</div><div className="text-xs text-emerald-200 mt-0.5">{l}</div></div>
          ))}
        </div>
      </motion.div>

      <motion.section initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-50px" }} variants={fadeUp} className="px-6 py-24 max-w-5xl mx-auto">
        <div className="text-center mb-14"><h2 className="text-3xl font-semibold text-zinc-900 dark:text-white mb-3">Everything you need to go green</h2></div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { icon: <Brain className="w-6 h-6 text-blue-500 dark:text-blue-400" />, title: 'AI Coach', desc: 'Personalized analysis, ranked tips with kg savings, and daily advice.' },
            { icon: <TrendingDown className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />, title: 'Carbon Calculator', desc: '5-category DEFRA-grade calculator: transport, energy, diet, shopping, waste.' },
            { icon: <Globe className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />, title: 'Route Optimizer', desc: 'Compare car, bus, train, bike, walk with real CO₂e data via OpenStreetMap + OSRM.' },
            { icon: <Zap className="w-6 h-6 text-amber-500 dark:text-amber-400" />, title: '4 ML Models', desc: 'GBM emission predictor, RF churn classifier, eco score regressor, anomaly detector — all scikit-learn.' },
            { icon: <Users className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />, title: 'Friends & Leaderboard', desc: 'Add friends by username, compete on eco score, celebrate milestones together.' },
            { icon: <Leaf className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />, title: 'Goals & Gamification', desc: 'XP, levels, streaks, 14 badges, weekly challenges. Every action earns points.' },
          ].map(f => (
            <div key={f.title} className="bg-emerald-50 dark:bg-zinc-900 rounded-2xl p-6 border border-emerald-100 dark:border-zinc-800 transition-colors">
              <div className="w-10 h-10 bg-white dark:bg-zinc-800 rounded-xl flex items-center justify-center mb-4 shadow-sm">{f.icon}</div>
              <h3 className="font-semibold text-zinc-900 dark:text-white mb-2">{f.title}</h3>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </motion.section>

      <motion.section initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-50px" }} variants={fadeUp} className="bg-gradient-to-br from-green-800 to-green-900 dark:from-green-900 dark:to-gray-900 px-6 py-20 text-center">
        <h2 className="text-3xl font-semibold text-white mb-4">Start your green journey today</h2>
        <p className="text-emerald-200 mb-8 max-w-md mx-auto">Free. No credit card. Just a better planet.</p>
        <Link to={user ? "/dashboard" : "/register"} className="inline-flex items-center gap-2 bg-white text-emerald-800 font-semibold px-8 py-3.5 rounded-xl hover:bg-emerald-50 transition-all">
          {user ? 'Go to Dashboard' : 'Create free account'} <ArrowRight className="w-4 h-4" />
        </Link>
      </motion.section>

      <footer className="border-t border-zinc-100 dark:border-zinc-800 px-6 py-8 flex items-center justify-between text-sm text-zinc-400 dark:text-zinc-500">
        <div className="flex items-center gap-2"><Leaf className="w-4 h-4 text-emerald-500 dark:text-emerald-600" /> GreenMeter © 2025</div>
        <Link to="/about" className="hover:text-zinc-600 dark:hover:text-zinc-300">About</Link>
      </footer>
    </div>
  )
}

export function AboutPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 transition-colors">
      <header className="flex items-center justify-between px-6 py-4 border-b border-emerald-100 dark:border-zinc-800 sticky top-0 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-sm z-50">
        <Link to="/" className="flex items-center gap-2">
          <img src="/GMICON.jpeg" className="w-8 h-8 rounded-xl object-cover" alt="GreenMeter Logo" />
          <span className="font-semibold text-emerald-900 dark:text-zinc-100">GreenMeter</span>
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link to="/register" className="btn-primary text-sm">Get started free →</Link>
        </div>
      </header>
      <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} className="max-w-3xl mx-auto px-6 py-16 space-y-10 text-zinc-600 dark:text-zinc-400 leading-relaxed">
        <div><h1 className="text-4xl font-semibold text-zinc-900 dark:text-white mb-4">About GreenMeter</h1><p className="text-xl text-zinc-500 dark:text-zinc-400 font-light">AI carbon tracking with real machine learning models.</p></div>
        {[
          ['How it works', 'GreenMeter calculates your weekly carbon footprint across 5 categories using DEFRA-grade emission factors. Every calculation is stored and used to trend your progress over time.'],
          ['AI Coach', 'The AI coach reads your recent logs and goals to produce personalized analysis, ranked tips with estimated CO₂e savings, and daily motivational messages.'],
          ['Real ML Models', '4 scikit-learn models run as a FastAPI microservice: a Gradient Boosting Regressor for emission prediction, a Random Forest for churn risk classification, a GBM for eco score regression, and a Random Forest for category anomaly detection.'],
          ['Gamification', 'XP awards, level progression (sqrt formula), 14 badge types, daily streaks with grace day, weekly challenges, and friends leaderboards keep sustainability engaging long-term.'],
          ['Tech stack', 'React 18 + TypeScript + Tailwind (frontend) · Express + MongoDB + Mongoose (backend) · AI Coach · scikit-learn FastAPI (ML) · OpenStreetMap + OSRM (routing)'],
        ].map(([t, c]) => <section key={t as string}><h2 className="text-xl font-semibold text-zinc-900 dark:text-white mb-3">{t}</h2><p>{c}</p></section>)}
        <div className="flex gap-4 pt-4"><Link to="/register" className="btn-primary px-6 py-3">Start tracking →</Link><Link to="/" className="btn-secondary px-6 py-3">Back home</Link></div>
      </motion.div>
    </div>
  )
}
