import { Router, Request, Response } from 'express';
import {
  register,
  login,
  logout,
  validateSession,
  changePassword,
} from '../services/authService.js';
import { authenticate } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { AUTH_ERRORS, VALIDATION_ERRORS, ERROR_MESSAGES } from '../utils/errorCodes.js';
import logger from '../utils/logger.js';
import type { RegisterRequest, LoginRequest, AuthRequest } from '../types/index.js';

const router = Router();

// Apply stricter rate limiting to auth endpoints (Requirements: 9.5)
router.use(authRateLimiter);

/**
 * POST /api/auth/register
 * Register a new user
 * Requirements: 1.1, 1.2, 1.6, 1.7, 4.2
 */
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password, selectedCategories } = req.body as RegisterRequest;

    // Validate required fields
    if (!username || !password || !selectedCategories) {
      res.status(400).json({
        error: {
          code: VALIDATION_ERRORS.MISSING_FIELDS,
          message: ERROR_MESSAGES[VALIDATION_ERRORS.MISSING_FIELDS],
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    // Register user
    const result = await register(username, password, selectedCategories);

    logger.info('User registered successfully', { username, userId: result.userId });

    res.status(201).json(result);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Registration failed';
    
    logger.error('Registration failed', { error: errorMessage, username: req.body.username });

    // Determine appropriate status code and error code
    let statusCode = 500;
    let errorCode = 'INTERNAL_ERROR';

    if (errorMessage.includes('already exists')) {
      statusCode = 409;
      errorCode = AUTH_ERRORS.USERNAME_EXISTS;
    } else if (errorMessage.includes('Password must')) {
      statusCode = 400;
      errorCode = AUTH_ERRORS.PASSWORD_COMPLEXITY;
    } else if (errorMessage.includes('category')) {
      statusCode = 400;
      errorCode = VALIDATION_ERRORS.INVALID_CATEGORY_SELECTION;
    }

    res.status(statusCode).json({
      error: {
        code: errorCode,
        message: errorMessage,
        timestamp: new Date().toISOString(),
      },
    });
  }
});

/**
 * POST /api/auth/login
 * Authenticate user and create session
 * Requirements: 2.1, 2.2, 2.3
 */
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body as LoginRequest;

    // Validate required fields
    if (!username || !password) {
      res.status(400).json({
        error: {
          code: VALIDATION_ERRORS.MISSING_FIELDS,
          message: ERROR_MESSAGES[VALIDATION_ERRORS.MISSING_FIELDS],
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    // Login user
    const result = await login(username, password);

    logger.info('User logged in successfully', { username, userId: result.userId });

    res.status(200).json(result);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Login failed';
    
    logger.warn('Login attempt failed', { username: req.body.username });

    res.status(401).json({
      error: {
        code: AUTH_ERRORS.INVALID_CREDENTIALS,
        message: errorMessage,
        timestamp: new Date().toISOString(),
      },
    });
  }
});

/**
 * POST /api/auth/logout
 * Terminate user session
 * Requirements: 2.6
 */
router.post('/logout', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.substring(7); // Remove 'Bearer ' prefix

    if (!token) {
      res.status(400).json({
        error: {
          code: AUTH_ERRORS.INVALID_TOKEN,
          message: ERROR_MESSAGES[AUTH_ERRORS.INVALID_TOKEN],
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    await logout(token);

    logger.info('User logged out successfully', { userId: req.user?.id });

    res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Logout failed';
    
    logger.error('Logout failed', { error: errorMessage, userId: req.user?.id });

    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: errorMessage,
        timestamp: new Date().toISOString(),
      },
    });
  }
});

/**
 * GET /api/auth/validate
 * Validate current session
 * Requirements: 2.5
 */
router.get('/validate', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  // If we reach here, the authenticate middleware has already validated the session
  res.status(200).json({
    valid: true,
    user: req.user,
  });
});

/**
 * PUT /api/auth/password
 * Change user password
 * Requirements: 5.2, 5.3, 5.4
 */
router.put('/password', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validate required fields
    if (!currentPassword || !newPassword) {
      res.status(400).json({
        error: {
          code: VALIDATION_ERRORS.MISSING_FIELDS,
          message: ERROR_MESSAGES[VALIDATION_ERRORS.MISSING_FIELDS],
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    if (!req.user) {
      res.status(401).json({
        error: {
          code: AUTH_ERRORS.INVALID_TOKEN,
          message: ERROR_MESSAGES[AUTH_ERRORS.INVALID_TOKEN],
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    await changePassword(req.user.id, currentPassword, newPassword);

    logger.info('Password changed successfully', { userId: req.user.id });

    res.status(200).json({ message: 'Password changed successfully' });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Password change failed';
    
    logger.error('Password change failed', { error: errorMessage, userId: req.user?.id });

    // Determine appropriate status code and error code
    let statusCode = 500;
    let errorCode = 'INTERNAL_ERROR';

    if (errorMessage.includes('Password must')) {
      statusCode = 400;
      errorCode = AUTH_ERRORS.PASSWORD_COMPLEXITY;
    } else if (errorMessage.includes('incorrect')) {
      statusCode = 401;
      errorCode = AUTH_ERRORS.PASSWORD_VERIFICATION_FAILED;
    }

    res.status(statusCode).json({
      error: {
        code: errorCode,
        message: errorMessage,
        timestamp: new Date().toISOString(),
      },
    });
  }
});

export default router;
