const ML_BASE = process.env.ML_SERVICE_URL || 'http://localhost:8000'

async function callML<T>(endpoint: string, body: Record<string, unknown>): Promise<T | null> {
  try {
    const res = await fetch(`${ML_BASE}${endpoint}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return null
    return res.json() as T
  } catch { console.warn(`[ML] ${endpoint} unavailable`); return null }
}

export interface EmissionPrediction { predicted_kg: number; lower_bound: number; upper_bound: number; trend_direction: string; trend_pct: number; confidence: string }
export interface ChurnPrediction    { risk_band: string; risk_score: number; probabilities: Record<string,number>; top_risk_factors: string[] }
export interface EcoScorePrediction { eco_score: number; grade: string; percentile_estimate: number; breakdown: Record<string,number> }
export interface CategoryAnomaly    { spike_category: string; confidence: number; all_ratios: Record<string,number>; is_anomalous: boolean; recommendation: string }
export interface ForecastPoint      { week: number; predicted_kg: number; lower_bound: number; upper_bound: number }

export const mlService = {
  predictNextWeek:   (history: number[], streak=0, level=1) => callML<EmissionPrediction>('/predict/emission',  { weekly_history:history, country_avg_monthly:180, current_streak:streak, level }),
  predictChurn:      (s: Record<string,number>)             => callML<ChurnPrediction>   ('/predict/churn',     { login_days_30d:s.loginDays, calc_count_30d:s.calcCount, days_since_last_activity:s.daysSince, streak_breaks_30d:s.streakBreaks, abandoned_goals:s.abandonedGoals, tips_saved_30d:s.tipsSaved, badges_earned_total:s.badges, has_friends:s.hasFriends }),
  predictEcoScore:   (p: Record<string,number>)             => callML<EcoScorePrediction>('/predict/eco-score', p),
  detectAnomaly:     (cur: Record<string,number>, avg: Record<string,number>) => callML<CategoryAnomaly>('/predict/category-anomaly', { transport_kg:cur.transport, energy_kg:cur.energy, diet_kg:cur.diet, shopping_kg:cur.shopping, waste_kg:cur.waste, avg_transport:avg.transport, avg_energy:avg.energy, avg_diet:avg.diet, avg_shopping:avg.shopping, avg_waste:avg.waste }),
  forecast:          (history: number[], weeks=13, streak=0, level=1) => callML<ForecastPoint[]>('/predict/forecast', { weekly_history:history, forecast_weeks:weeks, country_avg_monthly:180, current_streak:streak, level }),
  health:            async () => { try { const r=await fetch(`${ML_BASE}/health`,{signal:AbortSignal.timeout(2000)}); const d=await r.json() as any; return d.models_loaded===true } catch { return false } },
}
