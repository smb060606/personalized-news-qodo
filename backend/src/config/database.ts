import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test connection
pool.on('connect', () => {
  console.log('Database connected successfully');
});

pool.on('error', (err) => {
  console.error('Unexpected database error:', err);
  process.exit(-1);
});

/**
 * Health check function to verify database connectivity
 * @returns Promise<boolean> - true if connection is healthy, false otherwise
 */
export async function healthCheck(): Promise<boolean> {
  try {
    const result = await pool.query('SELECT 1');
    return result.rows.length === 1;
  } catch (error) {
    console.error('Database health check failed:', error);
    return false;
  }
}

/**
 * Execute a query with automatic retry logic
 * @param queryText - SQL query string
 * @param params - Query parameters
 * @param maxRetries - Maximum number of retry attempts (default: 2)
 * @returns Query result
 */
export async function queryWithRetry<T extends pg.QueryResultRow = any>(
  queryText: string,
  params: any[] = [],
  maxRetries: number = 2
): Promise<pg.QueryResult<T>> {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await pool.query<T>(queryText, params);
      return result;
    } catch (error) {
      lastError = error as Error;
      console.error(`Query attempt ${attempt + 1} failed:`, error);
      
      // Don't retry on the last attempt
      if (attempt < maxRetries) {
        // Wait 100ms before retrying
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
  }
  
  throw lastError;
}

/**
 * Execute a transaction with automatic retry logic
 * @param callback - Function containing transaction logic
 * @param maxRetries - Maximum number of retry attempts (default: 2)
 * @returns Transaction result
 */
export async function transaction<T>(
  callback: (client: pg.PoolClient) => Promise<T>,
  maxRetries: number = 2
): Promise<T> {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      lastError = error as Error;
      console.error(`Transaction attempt ${attempt + 1} failed:`, error);
      
      // Don't retry on the last attempt
      if (attempt < maxRetries) {
        // Wait 100ms before retrying
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    } finally {
      client.release();
    }
  }
  
  throw lastError;
}

/**
 * Gracefully close the database connection pool
 */
export async function closePool(): Promise<void> {
  await pool.end();
  console.log('Database connection pool closed');
}

export default pool;
