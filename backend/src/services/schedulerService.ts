import cron from 'node-cron';
import { cleanupExpiredSessions } from './authService.js';
import logger from '../utils/logger.js';

/**
 * Initialize scheduled tasks
 * Requirements: 2.5
 */
export function initializeScheduler(): void {
  // Cleanup expired sessions every hour
  cron.schedule('0 * * * *', async () => {
    try {
      logger.info('Running scheduled session cleanup');
      const deletedCount = await cleanupExpiredSessions();
      logger.info(`Cleaned up ${deletedCount} expired sessions`);
    } catch (error) {
      logger.error('Session cleanup failed', { error });
    }
  });

  logger.info('Scheduler initialized: Session cleanup will run every hour');
}
