// User types
export interface User {
  id: number;
  username: string;
  biasScale: number;
  createdAt: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  selectedCategories: number[];
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  userId: number;
  username: string;
  token: string;
  expiresAt?: string;
}

// Category types
export interface Category {
  id: number;
  name: string;
  description?: string;
}

// Article types
export interface Article {
  id: number;
  title: string;
  url: string;
  summary: string;
  sourceName: string;
  engagementScore: number;
  publishedAt: string;
}

export interface CategoryFeed {
  categoryName: string;
  articles: Article[];
}

export interface NewsFeedResponse {
  feeds: CategoryFeed[];
  lastUpdated: string;
}

// Profile types
export interface UserProfile {
  userId: number;
  username: string;
  biasScale: number;
  selectedCategories: Category[];
  createdAt: string;
}

// Reading history types
export interface HistoryEntry {
  id: number;
  articleTitle: string;
  articleUrl: string;
  viewedAt: string;
}

export interface ReadingHistoryResponse {
  entries: HistoryEntry[];
  totalCount: number;
}

// Error types
export interface ApiError {
  code: string;
  message: string;
  timestamp: string;
  requestId?: string;
}
