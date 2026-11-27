import mongoose from 'mongoose'
import { Badge, Challenge, Tip } from '../models'

export async function connectDB() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/greenmeter')
  console.log(`✅ MongoDB connected: ${mongoose.connection.host}`)
  await seedData()
}

async function seedData() {
  if (await Badge.countDocuments() === 0) {
    await Badge.insertMany([
      { code:'first_calc',         name:'First Footprint',    description:'Logged your first carbon calculation',    icon:'🌱', xpReward:50,   rarity:'common'    },
      { code:'streak_7',           name:'7-Day Streak',       description:'Logged activity 7 days in a row',         icon:'🔥', xpReward:100,  rarity:'common'    },
      { code:'streak_30',          name:'30-Day Streak',      description:'Unstoppable — 30 days straight!',         icon:'🌟', xpReward:500,  rarity:'epic'      },
      { code:'reduce_10pct',       name:'10% Reduction',      description:'Cut your footprint by 10% in a month',    icon:'📉', xpReward:200,  rarity:'rare'      },
      { code:'reduce_25pct',       name:'25% Reduction',      description:'Cut your footprint by 25% in a month',    icon:'🎯', xpReward:500,  rarity:'epic'      },
      { code:'bike_commuter',      name:'Bike Commuter',      description:'Chose cycling over driving 10 times',     icon:'🚲', xpReward:150,  rarity:'common'    },
      { code:'meatless',           name:'Plant Pioneer',      description:'Logged 3 meatless days in a week',        icon:'🥗', xpReward:100,  rarity:'common'    },
      { code:'goal_first',         name:'Goal Setter',        description:'Created your first sustainability goal',  icon:'🎯', xpReward:50,   rarity:'common'    },
      { code:'goal_complete',      name:'Goal Crusher',       description:'Completed a sustainability goal',         icon:'🏆', xpReward:300,  rarity:'rare'      },
      { code:'carbon_neutral_week',name:'Carbon Neutral Week',description:'A week under 5 kg CO₂e total',           icon:'🌍', xpReward:1000, rarity:'legendary' },
      { code:'top10',              name:'Top 10%',            description:'Ranked in the top 10% globally',         icon:'⭐', xpReward:500,  rarity:'epic'      },
      { code:'first_friend',       name:'Social Greenie',     description:'Added your first friend',                 icon:'👥', xpReward:50,   rarity:'common'    },
      { code:'calc_10',            name:'Consistent Logger',  description:'Logged 10 carbon calculations',          icon:'📊', xpReward:150,  rarity:'common'    },
      { code:'solar_week',         name:'Solar Week',         description:'Zero energy emissions for a week',       icon:'☀️', xpReward:400,  rarity:'rare'      },
    ])
    console.log('🏅 Badges seeded')
  }

  if (await Challenge.countDocuments() === 0) {
    const mon = getMonday(new Date())
    await Challenge.insertMany([
      { weekStart: mon,             title:'Meatless Monday + Wednesday', description:'Skip meat 2 days this week.',    category:'diet',      xpReward:150, targetMetric:'meatless_days',  targetValue:2 },
      { weekStart: addDays(mon,7),  title:'Cycle to Work',               description:'Bike for 3 commutes this week.', category:'transport', xpReward:200, targetMetric:'cycling_trips',   targetValue:3 },
      { weekStart: addDays(mon,14), title:'Cold Shower Week',            description:'Save water heating energy.',     category:'energy',    xpReward:100, targetMetric:'cold_shower_days', targetValue:5 },
    ])
    console.log('⚡ Challenges seeded')
  }

  if (await Tip.countDocuments({ source:'curated' }) === 0) {
    await Tip.insertMany([
      { category:'transport', title:'Switch to public transit',    content:'Taking the bus or train instead of driving solo can reduce your transport emissions by up to 75%. Even 2 days/week makes a significant impact.', estimatedKgSaved:8.5,  source:'curated' },
      { category:'transport', title:'Combine errands into one trip',content:'Cold starts produce more emissions. Batching errands into one trip can cut fuel use by 20–40%.',                                                   estimatedKgSaved:3.2,  source:'curated' },
      { category:'diet',      title:'Try Meatless Monday',         content:'Skipping beef just one day per week saves ~3.6 kg CO₂e — equivalent to not driving for a day and a half.',                                          estimatedKgSaved:3.6,  source:'curated' },
      { category:'diet',      title:'Buy local seasonal produce',  content:'Local seasonal food has a lower transport footprint. It can cut food-miles emissions by up to 50%.',                                                 estimatedKgSaved:2.1,  source:'curated' },
      { category:'energy',    title:'Switch to LED bulbs',         content:'LEDs use 75% less energy than incandescent. Replacing 10 bulbs saves roughly 1,000 kWh per year.',                                                   estimatedKgSaved:0.5,  source:'curated' },
      { category:'energy',    title:'Unplug standby devices',      content:'Standby power accounts for 10% of home electricity use. Unplugging saves ~1.4 kg CO₂e/month.',                                                      estimatedKgSaved:1.4,  source:'curated' },
      { category:'shopping',  title:'Buy second-hand first',       content:'Choosing pre-owned clothing reduces fashion emissions by ~80% vs buying new. Check your local thrift store first.',                                   estimatedKgSaved:12.0, source:'curated' },
      { category:'waste',     title:'Start composting',            content:'Composting food scraps diverts waste from landfill where it would produce methane. Saves ~0.5 kg CO₂e per kg of food waste.',                       estimatedKgSaved:2.0,  source:'curated' },
    ])
    console.log('💡 Tips seeded')
  }
}

const getMonday = (d: Date) => { const day=d.getDay(); const m=new Date(d); m.setDate(d.getDate()-day+(day===0?-6:1)); m.setHours(0,0,0,0); return m }
const addDays   = (d: Date, n: number) => { const r=new Date(d); r.setDate(r.getDate()+n); return r }
