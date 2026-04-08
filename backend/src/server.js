import { createApp } from './app.js';
import { connectToDatabase } from './config/db.js';
import { env } from './config/env.js';
import { seedDatabase } from './services/seedService.js';

const start = async () => {
  await connectToDatabase();

  if (env.seedOnStartup) {
    await seedDatabase();
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Backend listening on http://localhost:${env.port}`);
  });
};

start().catch((error) => {
  console.error('Failed to start backend');
  console.error(error);
  process.exit(1);
});
