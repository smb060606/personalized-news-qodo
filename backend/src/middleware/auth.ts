import { Response, NextFunction } from 'express';
import { validateSession } from '../services/authService.js';
import { AUTH_ERRORS, ERROR_MESSAGES } from '../utils/errorCodes.js';
import type { AuthRequest } from '../types/index.js';

/**
 * Authentication middleware
 * Validates JWT token and attaches user info to request
 * Requirements: 2.5
 */
export async function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        error: {
          code: AUTH_ERRORS.INVALID_TOKEN,
          message: ERROR_MESSAGES[AUTH_ERRORS.INVALID_TOKEN],
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Validate session
    const user = await validateSession(token);

    // Attach user to request
    req.user = {
      id: user.userId,
      username: user.username,
    };

    next();
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Authentication failed';
    
    // Determine appropriate error code
    let errorCode: string = AUTH_ERRORS.INVALID_TOKEN;
    if (errorMessage.includes('expired')) {
      errorCode = AUTH_ERRORS.SESSION_EXPIRED;
    }

    res.status(401).json({
      error: {
        code: errorCode,
        message: errorMessage,
        timestamp: new Date().toISOString(),
      },
    });
  }
}

/**
 * Optional authentication middleware
 * Attaches user info if token is present, but doesn't require it
 */
export async function optionalAuthenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const user = await validateSession(token);
      req.user = {
        id: user.userId,
        username: user.username,
      };
    }

    next();
  } catch (error) {
    // Silently fail for optional auth
    next();
  }
}
