import Groq from 'groq-sdk'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

const MODEL = 'llama-3.3-70b-versatile'

const SYSTEM = `You are GreenMeter's AI eco-coach. You are warm, data-driven, and encouraging.
Always tie advice to the user's specific numbers. Be concise: 2–4 sentences max unless asked for more.
Never use generic platitudes. Every response should feel personally crafted.`

async function callGroq(prompt: string): Promise<string> {
  const completion = await groq.chat.completions.create({
    model: MODEL,
    max_tokens: 600,
    temperature: 0.7,
    messages: [
      { role: 'system', content: SYSTEM },
      { role: 'user',   content: prompt },
    ],
  })
  return completion.choices[0]?.message?.content?.trim() ?? ''
}

// ── Interfaces ────────────────────────────────────────────────
interface UserProfile {
  displayName: string
  level: number
  currentStreak: number
  ecoScore: number
  country: string
}

interface LogEntry {
  totalKg: number
  transportKg: number
  energyKg: number
  dietKg: number
  shoppingKg: number
  wasteKg: number
}

interface Goal { title: string; targetReductionPct?: number; status: string; targetDate?: string }
interface WeeklyEntry { totalKg: number; weekStart?: string }

// ── AI surfaces ───────────────────────────────────────────────

export async function getAnalysis(profile: UserProfile, recentLogs: LogEntry[], goals: Goal[]): Promise<string> {
  const last7 = recentLogs.slice(0, 7)
  const total = last7.reduce((s, l) => s + l.totalKg, 0)
  const topCat = last7.length ? getTopCategory(last7[0]) : 'transport'
  return callGroq(`Analyse ${profile.displayName}'s carbon data:
- Last 7 days total: ${total.toFixed(1)} kg CO₂e
- Biggest category: ${topCat}
- Eco score: ${profile.ecoScore}/100, Streak: ${profile.currentStreak} days
- Active goals: ${goals.map(g => g.title).join(', ') || 'none'}
Write a 2–3 sentence personal analysis with specific numbers.`)
}

export interface AIRecommendation {
  rank: number
  category: string
  title: string
  action: string
  estimatedKgSaved: number
}

export async function getRecommendations(profile: UserProfile, recentLogs: LogEntry[]): Promise<AIRecommendation[]> {
  const log = recentLogs[0]
  if (!log) return []
  const text = await callGroq(`Generate 3 ranked sustainability tips for ${profile.displayName}.
Latest: Transport ${log.transportKg?.toFixed(1)}kg, Energy ${log.energyKg?.toFixed(1)}kg, Diet ${log.dietKg?.toFixed(1)}kg, Shopping ${log.shoppingKg?.toFixed(1)}kg, Waste ${log.wasteKg?.toFixed(1)}kg.
Return ONLY a valid JSON array, no markdown:
[{"rank":1,"category":"transport","title":"Short title","action":"Specific step","estimatedKgSaved":2.5}]`)
  try {
    const clean = text.replace(/```json\n?|\n?```/g, '').trim()
    const parsed = JSON.parse(clean)
    return Array.isArray(parsed) ? parsed : []
  } catch { return [] }
}

export async function getDailyTip(profile: UserProfile, recentLogs: LogEntry[]): Promise<string> {
  const topCat = recentLogs[0] ? getTopCategory(recentLogs[0]) : 'transport'
  return callGroq(`One punchy daily eco tip for ${profile.displayName} (Level ${profile.level}, ${profile.currentStreak}-day streak).
Highest emission area: ${topCat}. 1 sentence tip + 1 sentence with estimated kg CO₂e impact.`)
}

export async function getPredictionNarrative(profile: UserProfile, weeklySeries: WeeklyEntry[]): Promise<string> {
  if (weeklySeries.length < 2) return ''
  const first = weeklySeries[0].totalKg
  const last  = weeklySeries[weeklySeries.length - 1].totalKg
  const trend = first > 0 ? ((last - first) / first * 100).toFixed(1) : '0'
  return callGroq(`${profile.displayName}'s emissions changed ${trend}% over ${weeklySeries.length} weeks (${Number(first).toFixed(1)}kg → ${Number(last).toFixed(1)}kg/week).
Write 2 sentences about trajectory. Include one specific action to accelerate improvement.`)
}

export async function getScenarioExplanation(profile: UserProfile, description: string, currentKg: number, modifiedKg: number): Promise<string> {
  const saved = currentKg - modifiedKg
  return callGroq(`Scenario for ${profile.displayName}: "${description}"
Current: ${currentKg.toFixed(1)} kg/week → Projected: ${modifiedKg.toFixed(1)} kg/week. Saving: ${saved.toFixed(1)} kg/week = ${(saved * 52).toFixed(0)} kg/year.
Write 1–2 motivating sentences comparing to something tangible (trees planted, driving days saved).`)
}

export async function getChurnMessage(profile: UserProfile, riskBand: string, reasons: string[]): Promise<string> {
  return callGroq(`${profile.displayName} has ${riskBand} churn risk. Reasons: ${reasons.join(', ')}.
Write one warm, non-pushy re-engagement sentence under 20 words focused on what they gain by returning.`)
}

function getTopCategory(log: LogEntry): string {
  const cats: Record<string, number> = {
    transport: log.transportKg, energy: log.energyKg,
    diet: log.dietKg, shopping: log.shoppingKg, waste: log.wasteKg,
  }
  return Object.entries(cats).sort(([, a], [, b]) => b - a)[0][0]
}

// ── Dispatcher (called by /api/ai/analyze route) ──────────────
export async function dispatchAI(type: string, payload: Record<string, unknown>): Promise<unknown> {
  const profile     = payload.profile as UserProfile
  const recentLogs  = (payload.recentLogs  as LogEntry[])     || []
  const goals       = (payload.goals       as Goal[])          || []
  const weeklySeries= (payload.weeklySeries as WeeklyEntry[])  || []

  switch (type) {
    case 'analyze':
      return getAnalysis(profile, recentLogs, goals)
    case 'recommend':
      return getRecommendations(profile, recentLogs)
    case 'daily_tip':
      return getDailyTip(profile, recentLogs)
    case 'predict_narrative':
      return getPredictionNarrative(profile, weeklySeries)
    case 'scenario': {
      const s = payload.scenario as { description: string; currentKg: number; modifiedKg: number }
      return getScenarioExplanation(profile, s.description, s.currentKg, s.modifiedKg)
    }
    case 'churn_message':
      return getChurnMessage(profile, payload.riskBand as string, (payload.riskReasons as string[]) || [])
    default:
      throw new Error(`Unknown AI type: ${type}`)
  }
}