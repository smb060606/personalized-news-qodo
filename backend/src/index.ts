import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import { initializeScheduler } from './services/schedulerService.js';
import { healthCheck } from './config/database.js';
import logger from './utils/logger.js';
import { apiRateLimiter } from './middleware/rateLimit.js';
import { requestLogger } from './middleware/requestLogger.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());

// CORS configuration (Requirements: 9.4)
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));

// Body parsing middleware
app.use(express.json());

// Request logging middleware (Requirements: 9.6)
app.use(requestLogger);

// Rate limiting middleware (Requirements: 9.5)
app.use('/api', apiRateLimiter);

// Health check endpoint
app.get('/api/health', async (req, res) => {
  const dbHealthy = await healthCheck();
  res.json({ 
    status: dbHealthy ? 'ok' : 'degraded',
    database: dbHealthy ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString() 
  });
});

// Basic route
app.get('/api', (req, res) => {
  res.json({ message: 'Personalized News API' });
});

// Authentication routes
app.use('/api/auth', authRoutes);

// Initialize scheduler for background tasks
initializeScheduler();

app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
});

export default app;
