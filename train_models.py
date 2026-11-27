"""
train_models.py — Trains 4 scikit-learn models and saves to ml/models/.
Run: python train_models.py
"""
import numpy as np, pandas as pd, joblib
from pathlib import Path
from sklearn.ensemble import GradientBoostingRegressor, RandomForestClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import mean_absolute_error, r2_score, accuracy_score, classification_report

DATA  = Path(__file__).parent / "data"
MDIR  = Path(__file__).parent / "models"
MDIR.mkdir(exist_ok=True)

# ── 1. Emission Predictor ─────────────────────────────────────
print("\n━━ 1. Emission Predictor (GBM Regressor)")
df = pd.read_csv(DATA/"emission_prediction.csv")
FEAT = ["w1","w2","w3","w4","w5","w6","w7","w8","country_avg_monthly","current_streak","level","trend_4w","trend_8w","mean_4w","std_4w","volatility"]
X, y = df[FEAT].values, df["target_next_week_kg"].values
Xtr,Xte,ytr,yte = train_test_split(X,y,test_size=0.2,random_state=42)
model = Pipeline([("sc",StandardScaler()),("gbm",GradientBoostingRegressor(n_estimators=200,max_depth=4,learning_rate=0.08,subsample=0.85,random_state=42))])
model.fit(Xtr,ytr); ypred=model.predict(Xte)
print(f"  MAE={mean_absolute_error(yte,ypred):.3f} kg  R²={r2_score(yte,ypred):.4f}  CV-R²={cross_val_score(model,X,y,cv=5,scoring='r2').mean():.4f}")
joblib.dump(model,MDIR/"emission_predictor.pkl"); joblib.dump(FEAT,MDIR/"emission_features.pkl")
fi=pd.DataFrame({"f":FEAT,"i":model.named_steps["gbm"].feature_importances_}).sort_values("i",ascending=False)
print("  Top features:", fi.head(4)["f"].tolist()); print("  ✅ emission_predictor.pkl")

# ── 2. Churn Classifier ───────────────────────────────────────
print("\n━━ 2. Churn Classifier (Random Forest)")
df = pd.read_csv(DATA/"churn_risk.csv")
FEAT = ["login_days_30d","calc_count_30d","days_since_last_activity","streak_breaks_30d","abandoned_goals","tips_saved_30d","badges_earned_total","has_friends"]
X, y = df[FEAT].values, df["risk_band"].values
Xtr,Xte,ytr,yte = train_test_split(X,y,test_size=0.2,random_state=42,stratify=y)
model = Pipeline([("sc",StandardScaler()),("rf",RandomForestClassifier(n_estimators=300,max_depth=8,min_samples_leaf=4,class_weight="balanced",random_state=42,n_jobs=-1))])
model.fit(Xtr,ytr); ypred=model.predict(Xte)
print(f"  Accuracy={accuracy_score(yte,ypred):.4f}")
print(classification_report(yte,ypred,target_names=["low","medium","high"]))
joblib.dump(model,MDIR/"churn_classifier.pkl"); joblib.dump(FEAT,MDIR/"churn_features.pkl")
print("  ✅ churn_classifier.pkl")

# ── 3. Eco Score Regressor ────────────────────────────────────
print("\n━━ 3. Eco Score Regressor (GBM)")
df = pd.read_csv(DATA/"eco_score.csv")
FEAT = ["monthly_kg","prev_monthly_kg","current_streak","country_avg_monthly","transport_pct","diet_pct","goals_active","goals_completed","badges_earned","month_over_month_change","pct_below_avg"]
X, y = df[FEAT].values, df["eco_score"].values
Xtr,Xte,ytr,yte = train_test_split(X,y,test_size=0.2,random_state=42)
model = Pipeline([("sc",StandardScaler()),("gbm",GradientBoostingRegressor(n_estimators=200,max_depth=4,learning_rate=0.08,random_state=42))])
model.fit(Xtr,ytr); ypred=np.clip(model.predict(Xte),0,100)
print(f"  MAE={mean_absolute_error(yte,ypred):.3f} pts  R²={r2_score(yte,ypred):.4f}  CV-R²={cross_val_score(model,X,y,cv=5,scoring='r2').mean():.4f}")
joblib.dump(model,MDIR/"eco_score_regressor.pkl"); joblib.dump(FEAT,MDIR/"eco_features.pkl")
print("  ✅ eco_score_regressor.pkl")

# ── 4. Category Anomaly ───────────────────────────────────────
print("\n━━ 4. Category Anomaly Detector (Random Forest)")
df = pd.read_csv(DATA/"category_anomaly.csv")
CATS = ["transport","energy","diet","shopping","waste"]
FEAT = [f"{c}_kg" for c in CATS]+[f"avg_{c}" for c in CATS]+[f"{c}_ratio" for c in CATS]
X, y = df[FEAT].values, df["spike_category"].values
Xtr,Xte,ytr,yte = train_test_split(X,y,test_size=0.2,random_state=42,stratify=y)
model = Pipeline([("sc",StandardScaler()),("rf",RandomForestClassifier(n_estimators=200,max_depth=8,random_state=42,n_jobs=-1))])
model.fit(Xtr,ytr); ypred=model.predict(Xte)
print(f"  Accuracy={accuracy_score(yte,ypred):.4f}")
print(classification_report(yte,ypred,target_names=CATS))
joblib.dump(model,MDIR/"category_anomaly.pkl"); joblib.dump(FEAT,MDIR/"category_features.pkl")
print("  ✅ category_anomaly.pkl")

print("\n🎉 All 4 models trained. Run: python app.py")
