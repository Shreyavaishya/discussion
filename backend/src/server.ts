import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';
import dns from 'node:dns';
import authRoutes from './routes/auth.js';
import forumRoutes from './routes/forum.js';
import { CreditConfig } from './models/CreditConfig.js';
import { apiLimiter } from './middleware/rateLimit.js';

dotenv.config();

// Validate required environment variables.
const MONGODB_URI = process.env.MONGODB_URI;
const JWT_SECRET = process.env.JWT_SECRET;
const FRONTEND_URL = process.env.FRONTEND_URL;

if (!MONGODB_URI) {
  throw new Error('MONGODB_URI is missing.');
}

if (!JWT_SECRET || JWT_SECRET.length < 64) {
  throw new Error(
    'JWT_SECRET is missing or insufficiently strong.'
  );
}

if (!FRONTEND_URL) {
  throw new Error('FRONTEND_URL is missing.');
}

// Preserve the working Atlas DNS configuration.
if (process.env.NODE_ENV !== 'production') {
  dns.setServers(['8.8.8.8', '8.8.4.4']);
}

const app = express();
const PORT = process.env.PORT || 5000;

app.disable('x-powered-by');

app.use(
  cors({
    origin: FRONTEND_URL,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

app.use('/api', apiLimiter);
app.use(express.json({ limit: '100kb' }));

app.use('/api/auth', authRoutes);
app.use('/api/forum', forumRoutes);

mongoose
  .connect(MONGODB_URI)
  .then(async () => {
    console.log('Successfully connected to MongoDB.');

    const configCount = await CreditConfig.countDocuments();

    if (configCount === 0) {
      await CreditConfig.create({
        baseCredit: 1,
        commonDifference: 2
      });

      console.log('Dynamic Credit Engine Rules initialized.');
    }

    app.listen(PORT, () => {
      console.log(
        `Full-Stack Forum Server is running on port ${PORT}`
      );
    });
  })
  .catch(() => {
    console.error('Database connection or initialization failed.');
    process.exit(1);
  });