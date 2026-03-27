import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger.js';

/**
 * Request logging middleware
 * Requirements: 9.6
 * 
 * Logs all incoming requests with method, path, IP, and response time
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const startTime = Date.now();
  const { method, path, ip } = req;

  // Log request
  logger.info('Incoming request', {
    method,
    path,
    ip,
    userAgent: req.get('user-agent'),
  });

  // Log response when finished
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const { statusCode } = res;

    const logLevel = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';

    logger[logLevel]('Request completed', {
      method,
      path,
      ip,
      statusCode,
      duration: `${duration}ms`,
    });
  });

  next();
}
