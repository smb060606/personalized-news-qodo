import * as fc from 'fast-check';
import request from 'supertest';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from '../auth.js';
import { apiRateLimiter, authRateLimiter } from '../../middleware/rateLimit.js';
import { requestLogger } from '../../middleware/requestLogger.js';

// Mock the database and services
jest.mock('../../config/database', () => ({
  __esModule: true,
  default: {
    query: jest.fn(),
  },
  queryWithRetry: jest.fn(),
  transaction: jest.fn(),
}));

jest.mock('../../services/authService', () => ({
  register: jest.fn(),
  login: jest.fn(),
  logout: jest.fn(),
  validateSession: jest.fn(),
  changePassword: jest.fn(),
}));

describe('Auth API Security Property-Based Tests', () => {
  let app: express.Application;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Create a fresh app instance for each test
    app = express();
    app.use(helmet());
    app.use(cors({
      origin: 'http://localhost:3000',
      credentials: true,
    }));
    app.use(express.json());
    app.use(requestLogger);
    app.use('/api', apiRateLimiter);
    app.use('/api/auth', authRoutes);
  });

  // Feature: personalized-news, Property 25: CORS Policy Enforcement
  describe('Property 25: CORS Policy Enforcement', () => {
    it('should include CORS headers in responses for allowed origins', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom('/api/auth/validate', '/api/auth/login', '/api/auth/register'),
          async (endpoint: string) => {
            const response = await request(app)
              .get(endpoint)
              .set('Origin', 'http://localhost:3000');

            // Verify CORS headers are present
            expect(response.headers['access-control-allow-origin']).toBeDefined();
          }
        ),
        { numRuns: 20 }
      );
    }, 10000);

    it('should handle preflight OPTIONS requests', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom('/api/auth/validate', '/api/auth/login', '/api/auth/register'),
          async (endpoint: string) => {
            const response = await request(app)
              .options(endpoint)
              .set('Origin', 'http://localhost:3000')
              .set('Access-Control-Request-Method', 'POST');

            // Preflight should succeed
            expect(response.status).toBeLessThan(500);
          }
        ),
        { numRuns: 20 }
      );
    }, 10000);
  });

  // Feature: personalized-news, Property 26: Rate Limiting
  describe('Property 26: Rate Limiting', () => {
    it('should include rate limit headers indicating limits are enforced', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom('/api/auth/validate', '/api/auth/login'),
          async (endpoint: string) => {
            const response = await request(app)
              .get(endpoint);

            // Verify rate limit headers are present (indicating rate limiting is active)
            expect(response.headers['ratelimit-limit']).toBeDefined();
            expect(response.headers['ratelimit-remaining']).toBeDefined();
            expect(response.headers['ratelimit-reset']).toBeDefined();
            
            // Verify the limit is set to a reasonable value
            const limit = parseInt(response.headers['ratelimit-limit']);
            expect(limit).toBeGreaterThan(0);
            expect(limit).toBeLessThanOrEqual(100);
          }
        ),
        { numRuns: 20 }
      );
    }, 10000);

    it('should return 429 status code when rate limit is exceeded', async () => {
      // Create a fresh app with very low rate limit for testing
      const testApp = express();
      testApp.use(helmet());
      testApp.use(cors({
        origin: 'http://localhost:3000',
        credentials: true,
      }));
      testApp.use(express.json());
      
      // Use a very low rate limit for testing (2 requests)
      const testRateLimiter = require('express-rate-limit').default({
        windowMs: 60000, // 1 minute
        max: 2, // Only 2 requests
        message: {
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests',
          },
        },
        standardHeaders: true,
        legacyHeaders: false,
      });
      
      testApp.use('/api/auth', testRateLimiter);
      testApp.use('/api/auth', authRoutes);

      // Make requests up to the limit
      const responses = [];
      for (let i = 0; i < 3; i++) {
        const response = await request(testApp)
          .get('/api/auth/validate');
        responses.push(response.status);
      }

      // At least one request should be rate limited (429)
      const hasRateLimitedResponse = responses.some(status => status === 429);
      expect(hasRateLimitedResponse).toBe(true);
    }, 15000);
  });
});
