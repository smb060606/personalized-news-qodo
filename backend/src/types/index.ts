import { Request } from 'express';

// User types
export interface User {
  id: number;
  username: string;
  password_hash: string;
  bias_scale: number;
  created_at: Date;
  updated_at: Date;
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
  created_at: Date;
}

// Article types
export interface Article {
  id: number;
  source_id: number;
  category_id: number;
  title: string;
  url: string;
  summary?: string;
  engagement_score: number;
  published_at: Date;
  fetched_at: Date;
  created_at: Date;
}

export interface ArticleDTO {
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
  articles: ArticleDTO[];
}

export interface NewsFeedResponse {
  feeds: CategoryFeed[];
  lastUpdated: string;
}

// News source types
export interface NewsSource {
  id: number;
  name: string;
  url: string;
  api_endpoint?: string;
  bias_classification: 'left' | 'center' | 'right';
  is_active: boolean;
  created_at: Date;
}

// Session types
export interface Session {
  id: number;
  user_id: number;
  token: string;
  expires_at: Date;
  created_at: Date;
}

// Reading history types
export interface ReadingHistory {
  id: number;
  user_id: number;
  article_id: number;
  viewed_at: Date;
}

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

// Social auth types
export interface SocialAuth {
  id: number;
  user_id: number;
  network: 'bluesky' | 'mastodon';
  access_token: string;
  refresh_token?: string;
  token_expires_at?: Date;
  created_at: Date;
  updated_at: Date;
}

// Profile types
export interface UserProfile {
  userId: number;
  username: string;
  biasScale: number;
  selectedCategories: Category[];
  createdAt: string;
}

// Express request with user
export interface AuthRequest extends Request {
  user?: {
    id: number;
    username: string;
  };
}

// Error types
export interface ApiError {
  code: string;
  message: string;
  timestamp: string;
  requestId?: string;
}
