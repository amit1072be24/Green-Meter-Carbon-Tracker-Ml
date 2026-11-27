Green Meter-Carbon-Tracker-Ml

GreenMeter — Carbon Footprint Tracker & ML Analytics (B.Tech CSE Final Year / Placement Project)
Full-stack web application for tracking personal carbon emissions with DEFRA emission calculations, Chart.js analytics, OpenStreetMap + OSRM eco-routing, AI coaching, and 4 scikit-learn ML models — complete with an Instant Demo Mode & offline local auth fallback so every feature runs directly in the browser without requiring MongoDB or API keys.

Key Features
Interactive Home & Footprint Simulator: Split editorial landing page with a live DEFRA calculator widget (Hostel / Metro, Daily Driver, Cycle + Solar presets + interactive sliders).
Zero-Setup Instant Demo & Local Auth Fallback:
Click "Try Instant Demo" on Home, Login, or Register, or sign in locally with demo@greenmeter.edu / demo1234.
If the Express/MongoDB backend (localhost:5000) is not running, Sign in and Create account automatically fall back to localStorage so the entire app works seamlessly in interviews.
5-Category Carbon Calculator: Multi-step DEFRA-factor calculator covering Transport, Energy, Diet, Shopping, and Waste, with automatic XP, level, and Eco Score updates.
Bento Dashboard & Analytics: Greeting & XP banner, EcoScoreRing, weekly vs. country-average status, category breakdown bars, and 16-week Chart.js trend & stacked bar charts.
4 Machine Learning Models (FastAPI + scikit-learn):
Emission Predictor — Gradient Boosting Regressor (next-week kg CO₂e + 8-week forecast)
Churn Classifier — Random Forest 3-class engagement risk (low / medium / high)
Eco Score Regressor — Gradient Boosting Regressor (0–100 score + factor breakdown)
Category Anomaly Detector — Random Forest 5-class spike detector
OSRM Eco-Route Optimizer: Geocodes locations via OpenStreetMap Nominatim and compares CO₂e across car, bus, train, bike, and walk routes using OSRM + Leaflet.
Gamification & Social: XP leveling (floor(sqrt(xp / 100)) + 1), daily streaks, 14 unlockable badges, weekly challenges, and global/friends leaderboards.
Light & Dark Mode: Persistent theme toggle across all pages.
Tech Stack
Layer	Technologies
Frontend	React 18, TypeScript, Vite, Tailwind CSS, Zustand, TanStack Query, React Router v6, Chart.js, Leaflet + OSRM
Backend	Node.js, Express, TypeScript, MongoDB, Mongoose, JWT (jsonwebtoken), bcryptjs, Zod
AI Coach	Groq API (groq-sdk, Llama 3.3 70B) via /api/ai/analyze
ML Service	Python, FastAPI, scikit-learn (Gradient Boosting & Random Forest)
Project Structure
text
greenmeter-carbon-tracker-ml/
├── client/                      # React 18 + TypeScript + Vite frontend (port 5173)
│   └── src/
│       ├── components/
│       │   ├── layout/          # AppLayout (grouped sidebar + desktop top bar)
│       │   ├── ui/              # Card, StatCard, AICard, EcoScoreRing, Button, Inputs
│       │   └── ThemeToggle.tsx  # Light / Dark mode toggle
│       ├── lib/
│       │   ├── api.ts           # Typed Axios client with automatic Demo Mode routing
│       │   ├── demoData.ts      # Pre-seeded student dataset, DEFRA math & local auth
│       │   ├── hooks.ts         # TanStack Query hooks
│       │   └── store.ts         # Zustand auth & demo-mode state
│       └── pages/               # Home, About/Architecture, Login/Register, Dashboard, Calculator, ML, etc.
├── server/                      # Express + MongoDB + TypeScript API (port 5000)
│   ├── seed.ts                  # Sample carbon log seeder
│   └── src/
│       ├── middleware/auth.ts   # JWT authentication middleware
│       ├── models/index.ts      # Mongoose schemas (User, CarbonLog, Goal, Badge, Tip, RouteTrip, etc.)
│       ├── routes/index.ts      # REST endpoints (/api/auth, /api/carbon, /api/ml, /api/ai, etc.)
│       └── services/            # carbon.ts (DEFRA factors), gemini.ts (Groq AI), mlService.ts, db.ts
├── ml/                          # Python FastAPI ML microservice (port 8000)
│   ├── generate_data.py         # Synthetic dataset generator (5,000 samples)
│   ├── train_models.py          # Trains and exports the 4 scikit-learn models
│   ├── app.py                   # FastAPI prediction server
│   └── requirements.txt
├── package.json                 # Root scripts (concurrently)
└── README.md
How to Run in VS Code
Option A: Quick Demo Mode (Recommended for Interviews — Frontend Only)

No MongoDB, Python, or API keys required:

powershell
cd client
npm install
npm run dev

Open http://localhost:5173 in your browser and:

Click "Try Instant Demo" (or "Live Demo →"), or
Open Login and sign in with demo@greenmeter.edu / demo1234, or
Click Create account to register locally in your browser.
Option B: Full-Stack Mode (Frontend + Express + MongoDB + Python ML)
Install JavaScript dependencies (from the root folder):
powershell
npm run install:all
Create server/.env (copy from server/.env.example):
env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/greenmeter
JWT_SECRET=change-this-to-a-long-random-secret
JWT_EXPIRES_IN=7d
GROQ_API_KEY=your-groq-api-key
ML_SERVICE_URL=http://localhost:8000
CLIENT_URL=http://localhost:5173
NODE_ENV=development
Train and set up Python ML models (one-time, from root):
powershell
npm run install:ml
npm run setup:ml
Ensure MongoDB is running (mongod locally or a MongoDB Atlas URI in MONGODB_URI).
Run all 3 services concurrently:
powershell
npm run dev
Frontend: http://localhost:5173
Backend API: http://localhost:5000/api
ML Microservice: http://localhost:8000
