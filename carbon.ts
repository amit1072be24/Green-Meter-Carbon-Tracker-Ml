export const EF = {
  transport: {
    car_petrol:  0.17092,
    car_diesel:  0.16354,
    car_electric: 0.05307,
    car_hybrid:  0.10650,
    bus:         0.08891,
    train:       0.03549,
    flight:      0.15102,
  },
  energy: {
    electricity_grid:      0.23314,
    electricity_renewable: 0.02472,
    electricity_mixed:     0.12893,
    gas:  0.20258,
    lpg:  1.55540,
  },
  diet: {
    beef:         3.00,
    pork:         1.20,
    poultry:      0.65,
    fish:         0.90,
    vegetarian:   0.30,
    vegan:        0.20,
  },
  shopping: {
    clothing:    0.0278,
    electronics: 0.0157,
    household:   0.0089,
    other:       0.0042,
  },
  waste: {
    landfill:           0.4553,
    recyclingReduction: 0.6,
  },
}

export const ROUTE_EF = { car: 0.17092, bus: 0.08891, train: 0.03549, bike: 0, walk: 0 }

export interface CarbonInputs {
  carKm?: number; carFuelType?: 'petrol'|'diesel'|'electric'|'hybrid'
  busKm?: number; trainKm?: number; flightKm?: number; bikeKm?: number
  electricityKwh?: number; electricitySource?: 'grid'|'renewable'|'mixed'
  gasKwh?: number; lpgKg?: number
  beefMeals?: number; porkMeals?: number; poultryMeals?: number
  fishMeals?: number; vegetarianMeals?: number; veganMeals?: number
  clothingSpend?: number; electronicsSpend?: number; householdSpend?: number; otherSpend?: number
  wasteKg?: number; recyclingPct?: number; composting?: boolean
}

export function calculateCarbon(i: CarbonInputs) {
  const carF = i.carFuelType === 'diesel' ? EF.transport.car_diesel
    : i.carFuelType === 'electric' ? EF.transport.car_electric
    : i.carFuelType === 'hybrid'   ? EF.transport.car_hybrid
    : EF.transport.car_petrol

  const transportKg = (i.carKm??0)*carF + (i.busKm??0)*EF.transport.bus + (i.trainKm??0)*EF.transport.train + (i.flightKm??0)*EF.transport.flight

  const elF = i.electricitySource === 'renewable' ? EF.energy.electricity_renewable
    : i.electricitySource === 'mixed' ? EF.energy.electricity_mixed
    : EF.energy.electricity_grid

  const energyKg = (i.electricityKwh??0)*elF + (i.gasKwh??0)*EF.energy.gas + (i.lpgKg??0)*EF.energy.lpg

  const dietKg = (i.beefMeals??0)*EF.diet.beef + (i.porkMeals??0)*EF.diet.pork + (i.poultryMeals??0)*EF.diet.poultry
    + (i.fishMeals??0)*EF.diet.fish + (i.vegetarianMeals??0)*EF.diet.vegetarian + (i.veganMeals??0)*EF.diet.vegan

  const shoppingKg = (i.clothingSpend??0)*EF.shopping.clothing + (i.electronicsSpend??0)*EF.shopping.electronics
    + (i.householdSpend??0)*EF.shopping.household + (i.otherSpend??0)*EF.shopping.other

  const wasteBase = (i.wasteKg??5)*EF.waste.landfill
  const wasteKg = Math.max(0, wasteBase*(1-((i.recyclingPct??0)/100)*EF.waste.recyclingReduction) - (i.composting?0.1:0))

  const totalKg = transportKg + energyKg + dietKg + shoppingKg + wasteKg
  return { totalKg: r(totalKg), transportKg: r(transportKg), energyKg: r(energyKg), dietKg: r(dietKg), shoppingKg: r(shoppingKg), wasteKg: r(wasteKg), inputs: i }
}

export function calcRouteEmission(distKm: number, mode: keyof typeof ROUTE_EF) {
  return r(distKm * ROUTE_EF[mode])
}

export function computeEcoScore(monthlyKg: number, prevMonthlyKg: number, streak: number, countryAvg = 180) {
  let score = Math.max(0, Math.min(70, (1 - monthlyKg/countryAvg)*70))
  if (prevMonthlyKg > 0) score += Math.max(-15, Math.min(15, (prevMonthlyKg-monthlyKg)/prevMonthlyKg*15))
  score += Math.min(15, streak*0.5)
  return Math.max(0, Math.min(100, Math.round(score*100)/100))
}

export function computeChurnRisk(loginDays: number, calcCount: number, daysSinceLast: number, streakBreaks: number, abandonedGoals: number) {
  let score = 0; const reasons: string[] = []
  if (daysSinceLast > 14)  { score += 30; reasons.push('No activity in 2+ weeks') }
  else if (daysSinceLast > 7) { score += 15; reasons.push('No activity in 7+ days') }
  if (calcCount === 0)  { score += 25; reasons.push('No calculations this month') }
  else if (calcCount < 2) { score += 10; reasons.push('Low logging frequency') }
  if (loginDays < 3)    { score += 20; reasons.push('Fewer than 3 logins this month') }
  if (streakBreaks > 1) { score += 15; reasons.push('Multiple streak breaks') }
  if (abandonedGoals > 0) { score += 10; reasons.push('Has abandoned goals') }
  score = Math.min(100, score)
  return { score, riskBand: score>=60?'high':score>=30?'medium':'low' as 'low'|'medium'|'high', reasons }
}

export function linearRegression(points: {x:number;y:number}[]) {
  const n = points.length; if (n < 2) return null
  const sx = points.reduce((s,p)=>s+p.x,0), sy = points.reduce((s,p)=>s+p.y,0)
  const sxy = points.reduce((s,p)=>s+p.x*p.y,0), sxx = points.reduce((s,p)=>s+p.x*p.x,0)
  const slope = (n*sxy - sx*sy)/(n*sxx - sx*sx)
  return { slope, intercept: (sy - slope*sx)/n }
}

const r = (n: number) => Math.round(n*1000)/1000
