import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool, { queryWithRetry, transaction } from '../config/database.js';
import { AUTH_ERRORS, ERROR_MESSAGES } from '../utils/errorCodes.js';
import type { User, Session, RegisterRequest, LoginRequest, AuthResponse } from '../types/index.js';

const BCRYPT_ROUNDS = 12;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRY = '24h';

/**
 * Password complexity validation
 * Requirements: 1.6, 5.4
 * - Minimum 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number
 */
export function validatePasswordComplexity(password: string): boolean {
  if (password.length < 8) {
    return false;
  }
  
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  
  return hasUppercase && hasLowercase && hasNumber;
}

/**
 * Hash password using bcrypt with cost factor 12
 * Requirements: 2.4
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Compare password with hash
 * Requirements: 2.4
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Register a new user
 * Requirements: 1.1, 1.2, 1.6, 1.7, 4.2
 */
export async function register(
  username: string,
  password: string,
  selectedCategories: number[]
): Promise<AuthResponse> {
  // Validate password complexity
  if (!validatePasswordComplexity(password)) {
    throw new Error(ERROR_MESSAGES[AUTH_ERRORS.PASSWORD_COMPLEXITY]);
  }

  // Validate category selection
  if (!selectedCategories || selectedCategories.length === 0) {
    throw new Error('At least one category must be selected');
  }

  // Hash password
  const passwordHash = await hashPassword(password);

  // Use transaction to ensure atomicity
  const result = await transaction(async (client) => {
    // Check if username exists
    const existingUser = await client.query<User>(
      'SELECT id FROM users WHERE username = $1',
      [username]
    );

    if (existingUser.rows.length > 0) {
      throw new Error(ERROR_MESSAGES[AUTH_ERRORS.USERNAME_EXISTS]);
    }

    // Create user with default bias scale (50%)
    const userResult = await client.query<User>(
      `INSERT INTO users (username, password_hash, bias_scale)
       VALUES ($1, $2, 50)
       RETURNING id, username, bias_scale, created_at`,
      [username, passwordHash]
    );

    const user = userResult.rows[0];

    // Insert user categories
    for (const categoryId of selectedCategories) {
      await client.query(
        'INSERT INTO user_categories (user_id, category_id) VALUES ($1, $2)',
        [user.id, categoryId]
      );
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRY }
    );

    // Calculate expiry time
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    // Store session
    await client.query(
      'INSERT INTO sessions (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [user.id, token, expiresAt]
    );

    return {
      userId: user.id,
      username: user.username,
      token,
      expiresAt: expiresAt.toISOString(),
    };
  });

  return result;
}

/**
 * Login user
 * Requirements: 2.1, 2.2, 2.3
 */
export async function login(username: string, password: string): Promise<AuthResponse> {
  // Fetch user
  const userResult = await queryWithRetry<User>(
    'SELECT id, username, password_hash FROM users WHERE username = $1',
    [username]
  );

  // Generic error message for security (don't reveal if username exists)
  if (userResult.rows.length === 0) {
    throw new Error(ERROR_MESSAGES[AUTH_ERRORS.INVALID_CREDENTIALS]);
  }

  const user = userResult.rows[0];

  // Compare password
  const isValid = await comparePassword(password, user.password_hash);

  if (!isValid) {
    throw new Error(ERROR_MESSAGES[AUTH_ERRORS.INVALID_CREDENTIALS]);
  }

  // Generate JWT token
  const token = jwt.sign(
    { userId: user.id, username: user.username },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRY }
  );

  // Calculate expiry time (24 hours)
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 24);

  // Store session
  await queryWithRetry(
    'INSERT INTO sessions (user_id, token, expires_at) VALUES ($1, $2, $3)',
    [user.id, token, expiresAt]
  );

  return {
    userId: user.id,
    username: user.username,
    token,
    expiresAt: expiresAt.toISOString(),
  };
}

/**
 * Validate session token
 * Requirements: 2.5
 */
export async function validateSession(token: string): Promise<{ userId: number; username: string }> {
  try {
    // Verify JWT
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: number; username: string };

    // Check if session exists and is not expired
    const sessionResult = await queryWithRetry<Session>(
      'SELECT user_id, expires_at FROM sessions WHERE token = $1',
      [token]
    );

    if (sessionResult.rows.length === 0) {
      throw new Error(ERROR_MESSAGES[AUTH_ERRORS.INVALID_TOKEN]);
    }

    const session = sessionResult.rows[0];

    // Check if session is expired
    if (new Date(session.expires_at) < new Date()) {
      throw new Error(ERROR_MESSAGES[AUTH_ERRORS.SESSION_EXPIRED]);
    }

    return {
      userId: decoded.userId,
      username: decoded.username,
    };
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error(ERROR_MESSAGES[AUTH_ERRORS.INVALID_TOKEN]);
    }
    throw error;
  }
}

/**
 * Logout user (invalidate token)
 * Requirements: 2.6
 */
export async function logout(token: string): Promise<void> {
  await queryWithRetry(
    'DELETE FROM sessions WHERE token = $1',
    [token]
  );
}

/**
 * Change user password
 * Requirements: 5.2, 5.3, 5.4
 */
export async function changePassword(
  userId: number,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  // Validate new password complexity
  if (!validatePasswordComplexity(newPassword)) {
    throw new Error(ERROR_MESSAGES[AUTH_ERRORS.PASSWORD_COMPLEXITY]);
  }

  // Fetch user
  const userResult = await queryWithRetry<User>(
    'SELECT password_hash FROM users WHERE id = $1',
    [userId]
  );

  if (userResult.rows.length === 0) {
    throw new Error('User not found');
  }

  const user = userResult.rows[0];

  // Verify current password
  const isValid = await comparePassword(currentPassword, user.password_hash);

  if (!isValid) {
    throw new Error(ERROR_MESSAGES[AUTH_ERRORS.PASSWORD_VERIFICATION_FAILED]);
  }

  // Hash new password
  const newPasswordHash = await hashPassword(newPassword);

  // Update password
  await queryWithRetry(
    'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
    [newPasswordHash, userId]
  );
}

/**
 * Cleanup expired sessions
 * Requirements: 2.5
 */
export async function cleanupExpiredSessions(): Promise<number> {
  const result = await queryWithRetry(
    'DELETE FROM sessions WHERE expires_at < CURRENT_TIMESTAMP'
  );

  return result.rowCount || 0;
}
