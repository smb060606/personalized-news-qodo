// Authentication Errors
export const AUTH_ERRORS = {
  INVALID_CREDENTIALS: 'AUTH_001',
  SESSION_EXPIRED: 'AUTH_002',
  INVALID_TOKEN: 'AUTH_003',
  PASSWORD_COMPLEXITY: 'AUTH_004',
  USERNAME_EXISTS: 'AUTH_005',
  PASSWORD_VERIFICATION_FAILED: 'AUTH_006',
} as const;

// Validation Errors
export const VALIDATION_ERRORS = {
  MISSING_FIELDS: 'VAL_001',
  INVALID_CATEGORY_SELECTION: 'VAL_002',
  INVALID_BIAS_SCALE: 'VAL_003',
  INVALID_ARTICLE_ID: 'VAL_004',
  INVALID_DATE_RANGE: 'VAL_005',
} as const;

// News Aggregation Errors
export const NEWS_ERRORS = {
  NO_SOURCES_AVAILABLE: 'NEWS_001',
  ALL_SOURCES_FAILED: 'NEWS_002',
  INSUFFICIENT_ARTICLES: 'NEWS_003',
  RATE_LIMIT_EXCEEDED: 'NEWS_004',
} as const;

// Social Integration Errors
export const SOCIAL_ERRORS = {
  AUTH_REQUIRED: 'SOCIAL_001',
  API_ERROR: 'SOCIAL_002',
  INVALID_NETWORK: 'SOCIAL_003',
  TOKEN_EXPIRED: 'SOCIAL_004',
} as const;

// Database Errors
export const DB_ERRORS = {
  CONNECTION_FAILED: 'DB_001',
  QUERY_TIMEOUT: 'DB_002',
  CONSTRAINT_VIOLATION: 'DB_003',
  RECORD_NOT_FOUND: 'DB_004',
} as const;

export const ERROR_MESSAGES = {
  // Authentication
  [AUTH_ERRORS.INVALID_CREDENTIALS]: 'Invalid credentials provided',
  [AUTH_ERRORS.SESSION_EXPIRED]: 'Your session has expired. Please log in again',
  [AUTH_ERRORS.INVALID_TOKEN]: 'Invalid authentication token',
  [AUTH_ERRORS.PASSWORD_COMPLEXITY]: 'Password must be at least 8 characters with one uppercase letter, one lowercase letter, and one number',
  [AUTH_ERRORS.USERNAME_EXISTS]: 'Username already exists',
  [AUTH_ERRORS.PASSWORD_VERIFICATION_FAILED]: 'Current password is incorrect',

  // Validation
  [VALIDATION_ERRORS.MISSING_FIELDS]: 'Required fields are missing',
  [VALIDATION_ERRORS.INVALID_CATEGORY_SELECTION]: 'At least one category must be selected',
  [VALIDATION_ERRORS.INVALID_BIAS_SCALE]: 'Bias scale must be 0, 25, 50, 75, or 100',
  [VALIDATION_ERRORS.INVALID_ARTICLE_ID]: 'Invalid article ID',
  [VALIDATION_ERRORS.INVALID_DATE_RANGE]: 'Invalid date range',

  // News
  [NEWS_ERRORS.NO_SOURCES_AVAILABLE]: 'No news sources available for this category',
  [NEWS_ERRORS.ALL_SOURCES_FAILED]: 'Unable to retrieve news at this time. Please try again later',
  [NEWS_ERRORS.INSUFFICIENT_ARTICLES]: 'Insufficient articles retrieved',
  [NEWS_ERRORS.RATE_LIMIT_EXCEEDED]: 'News API rate limit exceeded. Please try again later',

  // Social
  [SOCIAL_ERRORS.AUTH_REQUIRED]: 'Social network authentication required',
  [SOCIAL_ERRORS.API_ERROR]: 'Social network API error',
  [SOCIAL_ERRORS.INVALID_NETWORK]: 'Invalid social network specified',
  [SOCIAL_ERRORS.TOKEN_EXPIRED]: 'Social network token expired. Please re-authenticate',

  // Database
  [DB_ERRORS.CONNECTION_FAILED]: 'Database connection failed',
  [DB_ERRORS.QUERY_TIMEOUT]: 'Database query timeout',
  [DB_ERRORS.CONSTRAINT_VIOLATION]: 'Database constraint violation',
  [DB_ERRORS.RECORD_NOT_FOUND]: 'Record not found',
} as const;
