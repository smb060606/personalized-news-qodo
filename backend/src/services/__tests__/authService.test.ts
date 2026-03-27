import {
  validatePasswordComplexity,
  hashPassword,
  comparePassword,
  register,
  login,
  validateSession,
  logout,
  changePassword,
  cleanupExpiredSessions,
} from '../authService';
import pool from '../../config/database';
import jwt from 'jsonwebtoken';

// Mock the database
jest.mock('../../config/database', () => ({
  __esModule: true,
  default: {
    query: jest.fn(),
  },
  queryWithRetry: jest.fn(),
  transaction: jest.fn(),
}));

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('validatePasswordComplexity', () => {
    it('should return true for valid password', () => {
      expect(validatePasswordComplexity('Password123')).toBe(true);
      expect(validatePasswordComplexity('MyP@ssw0rd')).toBe(true);
      expect(validatePasswordComplexity('Abcdefg1')).toBe(true);
    });

    it('should return false for password less than 8 characters', () => {
      expect(validatePasswordComplexity('Pass1')).toBe(false);
      expect(validatePasswordComplexity('Abc123')).toBe(false);
    });

    it('should return false for password without uppercase', () => {
      expect(validatePasswordComplexity('password123')).toBe(false);
    });

    it('should return false for password without lowercase', () => {
      expect(validatePasswordComplexity('PASSWORD123')).toBe(false);
    });

    it('should return false for password without number', () => {
      expect(validatePasswordComplexity('Password')).toBe(false);
    });

    it('should return false for empty password', () => {
      expect(validatePasswordComplexity('')).toBe(false);
    });
  });

  describe('hashPassword and comparePassword', () => {
    it('should hash password and verify it correctly', async () => {
      const password = 'TestPassword123';
      const hash = await hashPassword(password);

      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(0);

      const isValid = await comparePassword(password, hash);
      expect(isValid).toBe(true);
    });

    it('should return false for incorrect password', async () => {
      const password = 'TestPassword123';
      const hash = await hashPassword(password);

      const isValid = await comparePassword('WrongPassword123', hash);
      expect(isValid).toBe(false);
    });

    it('should create different hashes for same password', async () => {
      const password = 'TestPassword123';
      const hash1 = await hashPassword(password);
      const hash2 = await hashPassword(password);

      expect(hash1).not.toBe(hash2);
      
      // Both should still verify correctly
      expect(await comparePassword(password, hash1)).toBe(true);
      expect(await comparePassword(password, hash2)).toBe(true);
    });
  });

  describe('register', () => {
    it('should reject password that does not meet complexity requirements', async () => {
      await expect(
        register('testuser', 'weak', [1, 2])
      ).rejects.toThrow('Password must be at least 8 characters');
    });

    it('should reject registration with no categories', async () => {
      await expect(
        register('testuser', 'Password123', [])
      ).rejects.toThrow('At least one category must be selected');
    });

    it('should reject duplicate username', async () => {
      const { transaction } = require('../../config/database');
      
      transaction.mockImplementation(async (callback: any) => {
        const mockClient = {
          query: jest.fn()
            .mockResolvedValueOnce({ rows: [{ id: 1 }] }), // Existing user found
        };
        return callback(mockClient);
      });

      await expect(
        register('existinguser', 'Password123', [1, 2])
      ).rejects.toThrow('Username already exists');
    });
  });

  describe('login', () => {
    it('should return generic error for non-existent user', async () => {
      const { queryWithRetry } = require('../../config/database');
      queryWithRetry.mockResolvedValueOnce({ rows: [] });

      await expect(
        login('nonexistent', 'Password123')
      ).rejects.toThrow('Invalid credentials provided');
    });

    it('should return generic error for incorrect password', async () => {
      const { queryWithRetry } = require('../../config/database');
      const hash = await hashPassword('CorrectPassword123');
      
      queryWithRetry.mockResolvedValueOnce({
        rows: [{
          id: 1,
          username: 'testuser',
          password_hash: hash,
        }],
      });

      await expect(
        login('testuser', 'WrongPassword123')
      ).rejects.toThrow('Invalid credentials provided');
    });
  });

  describe('validateSession', () => {
    it('should reject invalid JWT token', async () => {
      await expect(
        validateSession('invalid-token')
      ).rejects.toThrow('Invalid authentication token');
    });

    it('should reject expired session', async () => {
      const { queryWithRetry } = require('../../config/database');
      
      const token = jwt.sign(
        { userId: 1, username: 'testuser' },
        process.env.JWT_SECRET || 'your-secret-key-change-in-production',
        { expiresIn: '24h' }
      );

      // Mock expired session
      const expiredDate = new Date();
      expiredDate.setHours(expiredDate.getHours() - 25);

      queryWithRetry.mockResolvedValueOnce({
        rows: [{
          user_id: 1,
          expires_at: expiredDate,
        }],
      });

      await expect(
        validateSession(token)
      ).rejects.toThrow('Your session has expired');
    });
  });

  describe('changePassword', () => {
    it('should reject new password that does not meet complexity requirements', async () => {
      await expect(
        changePassword(1, 'OldPassword123', 'weak')
      ).rejects.toThrow('Password must be at least 8 characters');
    });

    it('should reject if current password is incorrect', async () => {
      const { queryWithRetry } = require('../../config/database');
      const hash = await hashPassword('CorrectPassword123');
      
      queryWithRetry.mockResolvedValueOnce({
        rows: [{
          password_hash: hash,
        }],
      });

      await expect(
        changePassword(1, 'WrongPassword123', 'NewPassword123')
      ).rejects.toThrow('Current password is incorrect');
    });
  });

  describe('cleanupExpiredSessions', () => {
    it('should return count of deleted sessions', async () => {
      const { queryWithRetry } = require('../../config/database');
      queryWithRetry.mockResolvedValueOnce({ rowCount: 5 });

      const count = await cleanupExpiredSessions();
      expect(count).toBe(5);
    });

    it('should return 0 if no sessions deleted', async () => {
      const { queryWithRetry } = require('../../config/database');
      queryWithRetry.mockResolvedValueOnce({ rowCount: 0 });

      const count = await cleanupExpiredSessions();
      expect(count).toBe(0);
    });
  });
});
