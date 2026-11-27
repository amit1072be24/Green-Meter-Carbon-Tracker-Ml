"""
generate_data.py — Creates synthetic training data for all 4 ML models.
Run: python generate_data.py
"""
import numpy as np
import pandas as pd
from pathlib import Path

rng = np.random.default_rng(42)
DATA = Path(__file__).parent / "data"
DATA.mkdir(exist_ok=True)
N = 5000

# ── 1. Emission Prediction ────────────────────────────────────
rows = []
for _ in range(N):
    base  = rng.uniform(10, 60)
    trend = rng.uniform(-0.8, 0.3)
    noise = rng.uniform(2, 8)
    s = [max(2, base + trend*i + rng.normal(0, noise)) for i in range(9)]
    rows.append({
        "w1":s[0],"w2":s[1],"w3":s[2],"w4":s[3],"w5":s[4],"w6":s[5],"w7":s[6],"w8":s[7],
        "country_avg_monthly": rng.choice([180,140,220,160,200]),
        "current_streak": int(rng.integers(0, 60)),
        "level": int(rng.integers(1, 10)),
        "trend_4w": (s[3]-s[0])/max(s[0],0.1),
        "trend_8w": (s[7]-s[0])/max(s[0],0.1),
        "mean_4w": np.mean(s[4:8]),
        "std_4w":  np.std(s[4:8]),
        "volatility": np.std(s)/max(np.mean(s),0.1),
        "target_next_week_kg": s[8],
    })
pd.DataFrame(rows).to_csv(DATA/"emission_prediction.csv", index=False)
print(f"✅ emission_prediction.csv  ({N} rows)")

# ── 2. Churn Risk ─────────────────────────────────────────────
rows = []
for _ in range(N):
    login_days = int(rng.integers(0, 30))
    calc_count = int(rng.integers(0, 20))
    days_since = int(rng.integers(0, 45))
    streak_brk = int(rng.integers(0, 5))
    abandoned  = int(rng.integers(0, 4))
    tips_saved = int(rng.integers(0, 10))
    badges     = int(rng.integers(0, 8))
    friends    = int(rng.integers(0, 2))
    score = 0
    if days_since > 14:  score += 30
    elif days_since > 7: score += 15
    if calc_count == 0:  score += 25
    elif calc_count < 2: score += 10
    if login_days < 3:   score += 20
    if streak_brk > 1:   score += 15
    if abandoned > 0:    score += 10
    if tips_saved > 3:   score -= 8
    if badges > 2:       score -= 10
    if friends:          score -= 5
    score = max(0, min(100, score + rng.normal(0, 5)))
    risk = 0 if score < 30 else (1 if score < 60 else 2)
    if rng.random() < 0.05: risk = int(rng.integers(0, 3))
    rows.append({ "login_days_30d":login_days,"calc_count_30d":calc_count,"days_since_last_activity":days_since,"streak_breaks_30d":streak_brk,"abandoned_goals":abandoned,"tips_saved_30d":tips_saved,"badges_earned_total":badges,"has_friends":friends,"risk_band":risk })
pd.DataFrame(rows).to_csv(DATA/"churn_risk.csv", index=False)
print(f"✅ churn_risk.csv           ({N} rows)")

# ── 3. Eco Score ──────────────────────────────────────────────
rows = []
for _ in range(N):
    mkg  = rng.uniform(20, 300)
    pmkg = rng.uniform(20, 300)
    streak = int(rng.integers(0, 90))
    cavg = rng.choice([180, 140, 220, 160, 200])
    goals_done = int(rng.integers(0, 10))
    badges = int(rng.integers(0, 14))
    base = max(0, min(70, (1 - mkg/cavg)*70))
    trend = max(-15, min(15, (pmkg-mkg)/max(pmkg,1)*15))
    score = max(0, min(100, base + trend + min(15,streak*0.5) + min(10,goals_done*2) + rng.normal(0,3)))
    rows.append({ "monthly_kg":mkg,"prev_monthly_kg":pmkg,"current_streak":streak,"country_avg_monthly":cavg,"transport_pct":rng.uniform(0.1,0.7),"diet_pct":rng.uniform(0.05,0.4),"goals_active":int(rng.integers(0,5)),"goals_completed":goals_done,"badges_earned":badges,"month_over_month_change":(mkg-pmkg)/max(pmkg,1),"pct_below_avg":max(0,(cavg-mkg)/cavg),"eco_score":round(score,2) })
pd.DataFrame(rows).to_csv(DATA/"eco_score.csv", index=False)
print(f"✅ eco_score.csv            ({N} rows)")

# ── 4. Category Anomaly ───────────────────────────────────────
rows = []
CATS = ["transport","energy","diet","shopping","waste"]
for _ in range(N):
    base = {c: rng.uniform(2, 20) for c in CATS}
    spike = int(rng.integers(0, 5))
    cur = {c: base[c]*rng.uniform(0.7,1.3) for c in CATS}
    cur[CATS[spike]] = base[CATS[spike]]*rng.uniform(2.0,5.0)
    rows.append({ **{f"{c}_kg":cur[c] for c in CATS}, **{f"avg_{c}":base[c] for c in CATS}, **{f"{c}_ratio":cur[c]/max(base[c],0.1) for c in CATS}, "spike_category":spike })
pd.DataFrame(rows).to_csv(DATA/"category_anomaly.csv", index=False)
print(f"✅ category_anomaly.csv     ({N} rows)")
print("\n✨ All datasets ready. Run: python train_models.py")
