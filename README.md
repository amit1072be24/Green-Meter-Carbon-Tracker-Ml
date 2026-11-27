Green Meter-Carbon-Tracker-Ml

Full-stack carbon footprint tracker built with React, TypeScript, Express, MongoDB, FastAPI, and 4 scikit-learn ML models. Includes DEFRA emission calculations, OSRM eco-route comparison, Chart.js analytics, AI coaching, and a zero-setup Instant Demo Mode.

Features
Carbon Calculator: 5 categories (Transport, Energy, Diet, Shopping, Waste) using DEFRA factors
ML Models (FastAPI + scikit-learn): Emission Predictor, Churn Classifier, Eco Score Regressor, Category Anomaly Detector
Eco-Route Optimizer: Compare car, bus, train, bike, and walk CO₂e via OpenStreetMap + OSRM
Instant Demo & Local Auth: Works in browser without MongoDB (demo@greenmeter.edu / demo1234)
Tech Stack
Frontend: React 18, TypeScript, Vite, Tailwind CSS, Zustand, TanStack Query, Chart.js, Leaflet
Backend: Node.js, Express, MongoDB, Mongoose, JWT, Groq SDK (GROQ_API_KEY)
ML: Python, FastAPI, scikit-learn (Gradient Boosting & Random Forest)
Run in VS Code
Option 1: Quick Demo Mode (Frontend Only)
powershell
cd client
npm install
npm run dev

Open http://localhost:5173 and click Try Instant Demo (or sign in with demo@greenmeter.edu / demo1234).

Option 2: Full Stack (Frontend + Backend + ML)
powershell
npm run install:all
npm run install:ml
npm run setup:ml

Create server/.env from server/.env.example (MONGODB_URI, JWT_SECRET, GROQ_API_KEY, ML_SERVICE_URL), start MongoDB, then run:

powershell
npm run dev
Frontend: http://localhost:5173 · API: http://localhost:5000/api · ML: http://localhost:8000
