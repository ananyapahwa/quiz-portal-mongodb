import mongoose from 'mongoose';
import { connectToDatabase } from './config/db.js';
import { seedDatabase } from './services/seedService.js';

const run = async () => {
  await connectToDatabase();
  await seedDatabase();
  console.log('Database seed completed');
  await mongoose.disconnect();
};

run().catch((error) => {
  console.error('Database seed failed');
  console.error(error);
  process.exit(1);
});
