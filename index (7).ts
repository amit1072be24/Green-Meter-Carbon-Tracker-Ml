import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'
import { connectDB } from './services/db'
import {
  authRouter, carbonRouter, goalsRouter, badgesRouter,
  leaderboardRouter, tipsRouter, challengesRouter, friendsRouter,
  routeTripsRouter, aiRouter, mlRouter, profileRouter, churnRouter,
} from './routes'

const app = express()

app.use(helmet())
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }))
app.use(express.json({ limit: '10kb' }))
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'))
app.use('/api', rateLimit({ windowMs: 15*60*1000, max: 300 }))
app.use('/api/auth', rateLimit({ windowMs: 15*60*1000, max: 20 }))

app.use('/api/auth',        authRouter)
app.use('/api/carbon',      carbonRouter)
app.use('/api/goals',       goalsRouter)
app.use('/api/badges',      badgesRouter)
app.use('/api/leaderboard', leaderboardRouter)
app.use('/api/tips',        tipsRouter)
app.use('/api/challenges',  challengesRouter)
app.use('/api/friends',     friendsRouter)
app.use('/api/trips',       routeTripsRouter)
app.use('/api/ai',          aiRouter)
app.use('/api/ml',          mlRouter)
app.use('/api/profile',     profileRouter)
app.use('/api/churn',       churnRouter)

app.get('/api/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }))
app.use((_req, res) => res.status(404).json({ success: false, message: 'Not found' }))
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.stack)
  res.status(500).json({ success: false, message: process.env.NODE_ENV === 'production' ? 'Server error' : err.message })
})

connectDB().then(() => {
  app.listen(parseInt(process.env.PORT || '5000'), () => {
    console.log(`🚀 GreenMeter API → http://localhost:${process.env.PORT || 5000}`)
    console.log(`🤖 Gemini AI: ${process.env.GEMINI_API_KEY ? '✅ configured' : '⚠️  GEMINI_API_KEY not set'}`)
    console.log(`🧠 ML service: ${process.env.ML_SERVICE_URL || 'http://localhost:8000'}`)
  })
}).catch(err => { console.error('❌ MongoDB connection failed:', err); process.exit(1) })
