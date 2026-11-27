# GreenMeter 🌿 — React + MongoDB + Gemini AI

> Full-stack carbon footprint tracker with **Google Gemini AI** coaching, 4 real **scikit-learn ML models**, gamification, and route optimization.

---

## Tech Stack

| Layer        | Technology                                        |
|---|---|
| Frontend     | React 18 + TypeScript + Tailwind CSS + Vite       |
| State        | Zustand (auth) + TanStack Query (server state)    |
| Routing      | React Router v6                                   |
| Charts       | Chart.js + react-chartjs-2                        |
| Maps         | Leaflet + react-leaflet + OpenStreetMap + OSRM    |
| Backend      | Node.js + Express + TypeScript                    |
| Database     | MongoDB + Mongoose                                |
| **AI**       | **Google Gemini 1.5 Flash** (`@google/generative-ai`) |
| **ML**       | **scikit-learn** (FastAPI Python microservice)    |
| Auth         | JWT + bcryptjs                                    |

---

## Project Structure

```
greenmeter/
├── client/                          # React frontend (Vite, port 5173)
│   └── src/
│       ├── lib/
│       │   ├── api.ts               # Axios API client — all typed calls
│       │   ├── store.ts             # Zustand auth store
│       │   └── hooks.ts             # TanStack Query hooks
│       ├── components/
│       │   ├── ui/index.tsx         # Card, Button, AICard, EcoScoreRing…
│       │   └── layout/AppLayout.tsx # Sidebar with Gemini badge
│       └── pages/                   # 16 pages (all re-exported individually)
│
├── server/                          # Express API (port 5000)
│   └── src/
│       ├── services/
│       │   ├── gemini.ts            # ← Gemini AI (replaces Anthropic)
│       │   ├── carbon.ts            # DEFRA emission factors + calculations
│       │   ├── mlService.ts         # Proxy to Python ML microservice
│       │   └── db.ts                # MongoDB connection + seed data
│       ├── models/index.ts          # All 9 Mongoose models
│       ├── middleware/auth.ts        # JWT protect + adminOnly
│       ├── routes/index.ts          # All API routes including /api/ml/*
│       └── index.ts                 # Express app entry
│
└── ml/                              # Python ML microservice (port 8000)
    ├── generate_data.py             # Generates 5,000 synthetic training samples
    ├── train_models.py              # Trains and saves all 4 models
    ├── app.py                       # FastAPI server
    ├── requirements.txt
    ├── data/                        # Generated CSVs (gitignored)
    └── models/                      # Saved .pkl files (gitignored)
```

---

## 🤖 Gemini AI Integration

Gemini 1.5 Flash powers **6 AI surfaces** via `server/src/services/gemini.ts`:

| Surface            | Trigger                    | Output                                   |
|---|---|---|
| `analyze`          | Dashboard load             | 2–3 sentence personal analysis           |
| `recommend`        | Results page               | 3 ranked tips (JSON) with kg CO₂e saved  |
| `daily_tip`        | Dashboard load             | 1 punchy daily tip                       |
| `predict_narrative`| Prediction page            | Trajectory narrative                     |
| `scenario`         | Prediction sliders         | What-if explanation (trees/driving equiv)|
| `churn_message`    | At-risk users              | Re-engagement message                    |

All AI calls go through `POST /api/ai/analyze` → Express → Gemini API.

---

## 🧠 ML Models (scikit-learn)

4 real trained models in `ml/`:

| Model                     | Algorithm                      | Target                    | Performance   |
|---|---|---|---|
| Emission Predictor        | Gradient Boosting Regressor    | Next week's kg CO₂e       | R² ~0.87      |
| Churn Classifier          | Random Forest (3-class)        | low / medium / high risk  | ~88% accuracy |
| Eco Score Regressor       | Gradient Boosting Regressor    | 0–100 eco score           | R² ~0.95      |
| Category Anomaly Detector | Random Forest (5-class)        | Spike category            | ~96% accuracy |

All predictions accessible via `/api/ml/*` endpoints and displayed on the **ML Models** page (`/ml`).

---

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Python 3.10+
- Google Gemini API key (free at [aistudio.google.com](https://aistudio.google.com))

### 1. Install all JS dependencies
```bash
cd greenmeter
npm run install:all
```

### 2. Configure server environment
```bash
cd server
cp .env.example .env
```

Edit `server/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/greenmeter
JWT_SECRET=any-long-random-secret-key
GEMINI_API_KEY=AIzaSy-your-gemini-api-key-here
ML_SERVICE_URL=http://localhost:8000
CLIENT_URL=http://localhost:5173
```

### 3. Get your Gemini API key
1. Go to [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Click **Create API key**
3. Paste it as `GEMINI_API_KEY` in `server/.env`
4. The free tier gives you **15 requests/minute** — more than enough for development

### 4. Set up Python ML service (one-time)
```bash
npm run install:ml      # pip install -r ml/requirements.txt
npm run setup:ml        # generates data + trains all 4 models (~60 seconds)
```

### 5. Start MongoDB
```bash
mongod
# OR use MongoDB Atlas — paste the URI into MONGODB_URI
```

### 6. Run everything
```bash
npm run dev
```

This starts all 3 services concurrently:
- **Frontend** → http://localhost:5173
- **API**      → http://localhost:5000/api
- **ML**       → http://localhost:8000

---

## API Reference

### Auth
| Method | Endpoint           | Body                                           |
|---|---|---|
| POST   | /api/auth/register | `{email, password, username, displayName, country}` |
| POST   | /api/auth/login    | `{email, password}`                            |
| GET    | /api/auth/me       | —                                              |

### Carbon
| Method | Endpoint              | Description                        |
|---|---|---|
| GET    | /api/carbon           | List logs (`?limit=30`)            |
| POST   | /api/carbon           | Log new calculation (auto XP)      |
| GET    | /api/carbon/weekly    | Weekly time series (`?weeks=16`)   |
| GET    | /api/carbon/predict   | 90-day forecast (`?days=90`)       |

### AI (Gemini)
| Method | Endpoint        | Body `type`                                        |
|---|---|---|
| POST   | /api/ai/analyze | `analyze`, `recommend`, `daily_tip`, `predict_narrative`, `scenario`, `churn_message` |

### ML (scikit-learn proxy)
| Method | Endpoint                   | Description                   |
|---|---|---|
| GET    | /api/ml/health             | ML service status             |
| GET    | /api/ml/predict/next-week  | GBM next-week prediction      |
| GET    | /api/ml/predict/forecast   | Multi-week forecast           |
| GET    | /api/ml/predict/churn      | RF churn risk classification  |
| GET    | /api/ml/predict/eco-score  | GBM eco score regression      |
| GET    | /api/ml/predict/anomaly    | RF category anomaly detection |

### Other routes
`/api/goals`, `/api/badges`, `/api/leaderboard/global`, `/api/leaderboard/friends`, `/api/tips`, `/api/challenges/current`, `/api/friends`, `/api/trips`, `/api/profile`

---

## Gamification

**XP awards:** Log calc +50 · Create goal +25 · Complete goal +300 · Save tip +5 · Add friend +30 · Route compare +10

**Level formula:** `level = floor(sqrt(xp / 100)) + 1`

**14 badges:** first_calc, streak_7, streak_30, reduce_10pct, reduce_25pct, bike_commuter, meatless, goal_first, goal_complete, carbon_neutral_week, top10, first_friend, calc_10, solar_week

**Eco Score (ML):** GBM model predicts 0–100 score from: emissions vs country avg (0–70pts) + improvement trend (±15pts) + streak bonus (up to 15pts) + goal completion (up to 10pts)

---

## Deployment

**Frontend** (Vercel / Netlify):
```bash
cd client && npm run build
# No env vars needed (proxies to /api)
```

**Backend** (Railway / Render / Fly.io):
```bash
cd server && npm run build && npm start
# Set: MONGODB_URI, JWT_SECRET, GEMINI_API_KEY, CLIENT_URL, NODE_ENV=production
```

**ML service** (Railway / Fly.io with Python buildpack):
```bash
cd ml
python generate_data.py && python train_models.py
uvicorn app:app --host 0.0.0.0 --port 8000
# Set ML_SERVICE_URL in server env to point here
```

**MongoDB:** Use [MongoDB Atlas](https://www.mongodb.com/atlas) free tier (512 MB — plenty for thousands of users).

---

## Environment Variables Summary

### server/.env
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/greenmeter
JWT_SECRET=<random-64-char-string>
JWT_EXPIRES_IN=7d
GEMINI_API_KEY=AIzaSy-<your-key>
ML_SERVICE_URL=http://localhost:8000
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### ML service (optional)
```
ML_PORT=8000   # default
```
