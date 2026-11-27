import mongoose from 'mongoose';
import { User, CarbonLog } from './src/models';

async function seed() {
  await mongoose.connect('mongodb://127.0.0.1:27017/greenmeter');
  console.log('Connected to DB');

  const users = await User.find();
  if (users.length === 0) {
    console.log('No users found! Please create a user first.');
    process.exit(0);
  }

  for (const user of users) {
    console.log(`Seeding data for user ${user.username}...`);
    // Clear existing logs
    await CarbonLog.deleteMany({ userId: user._id });

    const logs = [];
    for (let i = 16; i >= 0; i--) {
      const transportKg = 15 + Math.random() * 15;
      const energyKg = 10 + Math.random() * 10;
      const dietKg = 5 + Math.random() * 10;
      const shoppingKg = 2 + Math.random() * 8;
      const wasteKg = 1 + Math.random() * 4;
      
      // Gradually decrease emissions over time (older logs have higher emissions)
      const trend = (i / 16) * 5; 

      const log = new CarbonLog({
        userId: user._id,
        transportKg: transportKg + trend,
        energyKg: energyKg + trend,
        dietKg: dietKg + trend,
        shoppingKg: shoppingKg + trend,
        wasteKg: wasteKg + trend,
        totalKg: transportKg + energyKg + dietKg + shoppingKg + wasteKg + (trend * 5),
        createdAt: new Date(Date.now() - i * 7 * 24 * 60 * 60 * 1000),
        inputs: { note: "Seeded data" }
      });
      logs.push(log);
    }
    await CarbonLog.insertMany(logs);
    console.log(`Inserted ${logs.length} carbon logs for ${user.username}`);
  }

  console.log('Done!');
  process.exit(0);
}

seed().catch(console.error);
