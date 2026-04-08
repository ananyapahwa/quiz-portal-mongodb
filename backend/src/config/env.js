import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 4000),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/quiz-portal-mongodb',
  jwtSecret: process.env.JWT_SECRET || 'quiz-portal-dev-secret',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  seedOnStartup: process.env.SEED_ON_STARTUP !== 'false',
};
