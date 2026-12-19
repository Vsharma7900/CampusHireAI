import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import connectDB from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import jobRoutes from './routes/job.routes.js';
import scanRoutes from './routes/scan.routes.js';
import interviewRoutes from './routes/interview.routes.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  const configuredOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const allowedOrigins =
    process.env.NODE_ENV === 'production'
      ? configuredOrigins
      : Array.from(
          new Set([
            ...configuredOrigins,
            'http://localhost:5173',
            'http://localhost:5174',
          ])
        );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  // Ensure MongoDB connection is established on serverless cold starts
  app.use('/api', async (req, res, next) => {
    if (process.env.NODE_ENV === 'test') {
      return next();
    }
    try {
      await connectDB();
      return next();
    } catch (err) {
      return next(err);
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/jobs', jobRoutes);
  app.use('/api/scans', scanRoutes);
  app.use('/api/interviews', interviewRoutes);

  app.use((req, res) => {
    res.status(404).json({ message: 'API route not found.' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
      const multerMessage =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Resume PDF must be 5MB or smaller.'
          : err.message || 'File upload failed.';
      return res.status(400).json({ message: multerMessage });
    }

    const statusCode = err.statusCode || 500;
    const message =
      statusCode >= 500 && process.env.NODE_ENV === 'production'
        ? 'Internal server error.'
        : err.message || 'Internal server error.';

    return res.status(statusCode).json({ message });
  });

  return app;
}

const app = createApp();

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  const PORT = Number(process.env.PORT) || 5000;
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`CampusHire AI server listening on port ${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err.message);
      process.exit(1);
    });
}

export default app;
