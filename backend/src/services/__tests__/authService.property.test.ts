import * as fc from 'fast-check';
import {
  register,
} from '../authService';
import { queryWithRetry, transaction } from '../../config/database';

// Mock the database
jest.mock('../../config/database', () => ({
  __esModule: true,
  default: {
    query: jest.fn(),
  },
  queryWithRetry: jest.fn(),
  transaction: jest.fn(),
}));

describe('AuthService Property-Based Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Feature: personalized-news, Property 4: Category Selection Persistence
  describe('Property 4: Category Selection Persistence', () => {
    it('should persist selected categories for any valid set of category IDs', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate valid username (3-20 alphanumeric characters for faster generation)
          fc.string({ minLength: 3, maxLength: 20 }).filter(s => /^[a-zA-Z0-9]+$/.test(s)),
          // Generate valid password (meets complexity requirements)
          fc.string({ minLength: 5, maxLength: 10 }).map(s => 'A' + s + 'a1'), // Simple valid password
          // Generate array of 1-10 category IDs (valid range 1-10)
          fc.array(fc.integer({ min: 1, max: 10 }), { minLength: 1, maxLength: 10 })
            .map(arr => [...new Set(arr)]), // Remove duplicates
          async (username: string, password: string, selectedCategories: number[]) => {
            // Mock database transaction
            const mockTransaction = transaction as jest.MockedFunction<typeof transaction>;
            const mockQueryWithRetry = queryWithRetry as jest.MockedFunction<typeof queryWithRetry>;

            const userId = Math.floor(Math.random() * 10000);
            const storedCategories: number[] = [];

            mockTransaction.mockImplementation(async (callback: any) => {
              const mockClient = {
                query: jest.fn()
                  // Check for existing user (none found)
                  .mockResolvedValueOnce({ rows: [] })
                  // Create user
                  .mockResolvedValueOnce({
                    rows: [{
                      id: userId,
                      username,
                      bias_scale: 50,
                      created_at: new Date(),
                    }],
                  })
                  // Store each category
                  .mockImplementation(async (query: string, params: any[]) => {
                    if (query.includes('INSERT INTO user_categories')) {
                      storedCategories.push(params[1]);
                    }
                    return { rows: [] };
                  }),
              };
              return callback(mockClient);
            });

            // Register user with selected categories
            const result = await register(username, password, selectedCategories);

            // Verify user was created
            expect(result.userId).toBe(userId);
            expect(result.username).toBe(username);
            expect(result.token).toBeDefined();

            // Verify all selected categories were stored
            expect(storedCategories.length).toBe(selectedCategories.length);
            selectedCategories.forEach(categoryId => {
              expect(storedCategories).toContain(categoryId);
            });
          }
        ),
        { numRuns: 50, timeout: 10000 } // Reduced runs and increased timeout
      );
    }, 15000); // 15 second timeout for the test

    it('should reject registration with empty category selection', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 3, maxLength: 20 }).filter(s => /^[a-zA-Z0-9]+$/.test(s)),
          fc.string({ minLength: 5, maxLength: 10 }).map(s => 'A' + s + 'a1'),
          async (username: string, password: string) => {
            // Attempt to register with empty categories
            await expect(
              register(username, password, [])
            ).rejects.toThrow('At least one category must be selected');
          }
        ),
        { numRuns: 30 }
      );
    }, 10000); // 10 second timeout
  });
});
