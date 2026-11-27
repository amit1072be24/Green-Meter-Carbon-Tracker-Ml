"""
app.py — GreenMeter ML Microservice (FastAPI)
Serves 4 trained scikit-learn models.
Start: python app.py  OR  uvicorn app:app --reload --port 8000
"""
import os, numpy as np, joblib
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional

app = FastAPI(title="GreenMeter ML Service", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

MDIR  = Path(__file__).parent / "models"
CATS  = ["transport","energy","diet","shopping","waste"]
RISK  = ["low","medium","high"]

def load(name):
    p = MDIR/name
    return joblib.load(p) if p.exists() else None

m = {
    "emission": load("emission_predictor.pkl"),
    "churn":    load("churn_classifier.pkl"),
    "eco":      load("eco_score_regressor.pkl"),
    "cat":      load("category_anomaly.pkl"),
}
READY = all(v is not None for v in m.values())

@app.get("/health")
def health():
    return {"status":"ok","models_loaded":READY,"models":{k:v is not None for k,v in m.items()}}

# ── 1. Emission prediction ────────────────────────────────────
class EmissionReq(BaseModel):
    weekly_history: list[float] = Field(..., min_length=2, max_length=8)
    country_avg_monthly: float = 180.0
    current_streak: int = 0
    level: int = 1

@app.post("/predict/emission")
def predict_emission(req: EmissionReq):
    if not m["emission"]: raise HTTPException(503, "Model not loaded — run train_models.py")
    h = list(req.weekly_history)
    while len(h) < 8: h = [h[0]] + h
    t4 = (h[-1]-h[-4])/max(h[-4],0.1); t8=(h[-1]-h[0])/max(h[0],0.1)
    m4 = float(np.mean(h[-4:])); s4=float(np.std(h[-4:])); vol=s4/max(m4,0.1)
    X  = np.array([[*h,req.country_avg_monthly,req.current_streak,req.level,t4,t8,m4,s4,vol]])
    pred = max(0.0, float(m["emission"].predict(X)[0]))
    unc  = s4*0.5
    direction = "improving" if t4<-0.05 else ("worsening" if t4>0.05 else "stable")
    conf = "high" if len(req.weekly_history)>=6 else ("medium" if len(req.weekly_history)>=3 else "low")
    return {"predicted_kg":round(pred,3),"lower_bound":round(max(0,pred-unc),3),"upper_bound":round(pred+unc,3),"trend_direction":direction,"trend_pct":round(t4*100,1),"confidence":conf}

# ── 2. Churn classifier ───────────────────────────────────────
class ChurnReq(BaseModel):
    login_days_30d: int = 0
    calc_count_30d: int = 0
    days_since_last_activity: int = 0
    streak_breaks_30d: int = 0
    abandoned_goals: int = 0
    tips_saved_30d: int = 0
    badges_earned_total: int = 0
    has_friends: int = 0

@app.post("/predict/churn")
def predict_churn(req: ChurnReq):
    if not m["churn"]: raise HTTPException(503, "Model not loaded")
    X = np.array([[req.login_days_30d,req.calc_count_30d,req.days_since_last_activity,req.streak_breaks_30d,req.abandoned_goals,req.tips_saved_30d,req.badges_earned_total,req.has_friends]])
    probs = m["churn"].predict_proba(X)[0]
    cls   = int(np.argmax(probs))
    risk_score = float(probs[0]*0 + probs[1]*50 + probs[2]*100)
    # Build risk factors
    factors = []
    vals = [req.login_days_30d,req.calc_count_30d,req.days_since_last_activity,req.streak_breaks_30d,req.abandoned_goals]
    names= ["Infrequent logins","Low logging frequency","No recent activity","Streak breaks","Abandoned goals"]
    thresholds=[5,2,7,1,1]
    for n,v,t in zip(names,vals,thresholds):
        if v<t if names.index(n) in [0,1] else v>t: factors.append(n)
    return {"risk_band":RISK[cls],"risk_score":round(risk_score,1),"probabilities":{"low":round(float(probs[0]),3),"medium":round(float(probs[1]),3),"high":round(float(probs[2]),3)},"top_risk_factors":factors[:3] or ["Engagement is healthy"]}

# ── 3. Eco score ──────────────────────────────────────────────
class EcoReq(BaseModel):
    monthly_kg: float; prev_monthly_kg: float; current_streak: int = 0
    country_avg_monthly: float = 180.0; transport_pct: float = 0.4; diet_pct: float = 0.2
    goals_active: int = 0; goals_completed: int = 0; badges_earned: int = 0

@app.post("/predict/eco-score")
def predict_eco(req: EcoReq):
    if not m["eco"]: raise HTTPException(503, "Model not loaded")
    mom  = (req.monthly_kg-req.prev_monthly_kg)/max(req.prev_monthly_kg,1)
    pba  = max(0,(req.country_avg_monthly-req.monthly_kg)/req.country_avg_monthly)
    X    = np.array([[req.monthly_kg,req.prev_monthly_kg,req.current_streak,req.country_avg_monthly,req.transport_pct,req.diet_pct,req.goals_active,req.goals_completed,req.badges_earned,mom,pba]])
    score= float(np.clip(m["eco"].predict(X)[0],0,100))
    grade= "A" if score>=80 else "B" if score>=65 else "C" if score>=50 else "D" if score>=35 else "F"
    base = max(0,min(70,pba*70)); trend=max(-15,min(15,-mom*15)); streak_pts=min(15,req.current_streak*0.5); goal_pts=min(10,req.goals_completed*2)
    return {"eco_score":round(score,1),"grade":grade,"percentile_estimate":round(min(99,max(1,score)),1),"breakdown":{"emissions_vs_average":round(base,1),"improvement_trend":round(trend,1),"streak_bonus":round(streak_pts,1),"goal_completion_bonus":round(goal_pts,1)}}

# ── 4. Category anomaly ───────────────────────────────────────
class CatReq(BaseModel):
    transport_kg:float; energy_kg:float; diet_kg:float; shopping_kg:float; waste_kg:float
    avg_transport:float; avg_energy:float; avg_diet:float; avg_shopping:float; avg_waste:float

@app.post("/predict/category-anomaly")
def predict_anomaly(req: CatReq):
    if not m["cat"]: raise HTTPException(503, "Model not loaded")
    cur  = [req.transport_kg,req.energy_kg,req.diet_kg,req.shopping_kg,req.waste_kg]
    avgs = [req.avg_transport,req.avg_energy,req.avg_diet,req.avg_shopping,req.avg_waste]
    rats = [c/max(a,0.1) for c,a in zip(cur,avgs)]
    X    = np.array([cur+avgs+rats])
    probs= m["cat"].predict_proba(X)[0]; pred=int(np.argmax(probs))
    recs = {"transport":"Your transport emissions spiked. Try public transit or cycling.","energy":"Energy usage jumped. Check standby devices and try off-peak usage.","diet":"Diet emissions elevated. One less beef meal saves ~3 kg CO₂e.","shopping":"Shopping emissions high. Consider second-hand or delaying purchases.","waste":"Waste emissions up. Increase recycling rate or start composting."}
    return {"spike_category":CATS[pred],"spike_category_index":pred,"confidence":round(float(probs[pred]),3),"all_ratios":{c:round(r,2) for c,r in zip(CATS,rats)},"is_anomalous":rats[pred]>1.5,"recommendation":recs[CATS[pred]]}

# ── 5. Multi-week forecast ────────────────────────────────────
class ForecastReq(BaseModel):
    weekly_history: list[float] = Field(..., min_length=2, max_length=8)
    forecast_weeks: int = Field(13, ge=1, le=52)
    country_avg_monthly: float = 180.0
    current_streak: int = 0
    level: int = 1

@app.post("/predict/forecast")
def forecast(req: ForecastReq):
    if not m["emission"]: raise HTTPException(503, "Model not loaded")
    h = list(req.weekly_history)
    while len(h) < 8: h = [h[0]] + h
    results=[]; rolling=list(h); streak=req.current_streak
    for w in range(1, req.forecast_weeks+1):
        h8=rolling[-8:]; t4=(h8[-1]-h8[-4])/max(h8[-4],0.1); t8=(h8[-1]-h8[0])/max(h8[0],0.1)
        m4=float(np.mean(h8[-4:])); s4=float(np.std(h8[-4:])); vol=s4/max(m4,0.1)
        X=np.array([[*h8,req.country_avg_monthly,streak,req.level,t4,t8,m4,s4,vol]])
        pred=max(0.0,float(m["emission"].predict(X)[0])); unc=s4*(0.5+w*0.04)
        results.append({"week":w,"predicted_kg":round(pred,3),"lower_bound":round(max(0,pred-unc),3),"upper_bound":round(pred+unc,3)})
        rolling.append(pred); streak=min(streak+1,365)
    return results

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=int(os.getenv("ML_PORT","8000")), reload=True)
