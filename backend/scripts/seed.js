require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const { seedDatabase } = require('../src/services/seedService');

async function runSeed() {
  try {
    await connectDB(process.env.MONGO_URI);
    await seedDatabase();
    console.log('Database seeding complete.');
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

runSeed();
