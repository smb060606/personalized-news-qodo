# Personalized News - Project Structure

This document provides an overview of the project structure and organization.

## Monorepo Structure

The project uses a monorepo structure with npm workspaces, containing both frontend and backend applications.

```
personalized-news/
├── frontend/                 # React frontend application
├── backend/                  # Express backend application
├── docker-compose.yml        # Docker services (PostgreSQL, Redis)
├── package.json             # Root workspace configuration
└── README.md                # Main documentation
```

## Frontend Structure

**Technology:** React 18 + TypeScript + Vite + Tailwind CSS

```
frontend/
├── src/
│   ├── components/          # Reusable React components
│   │   ├── auth/           # Authentication components (Login, Register)
│   │   ├── news/           # News feed components
│   │   ├── profile/        # Profile management components
│   │   └── common/         # Shared UI components
│   │
│   ├── pages/              # Page-level components
│   │   ├── LoginPage.tsx
│   │   ├── RegisterPage.tsx
│   │   ├── NewsFeedPage.tsx
│   │   ├── ProfilePage.tsx
│   │   └── HistoryPage.tsx
│   │
│   ├── services/           # API service layer
│   │   ├── api.ts          # Axios instance with interceptors
│   │   ├── authService.ts  # Authentication API calls
│   │   ├── newsService.ts  # News API calls
│   │   └── profileService.ts
│   │
│   ├── hooks/              # Custom React hooks
│   │   ├── useAuth.ts      # Authentication hook
│   │   ├── useNewsFeed.ts  # News feed hook
│   │   └── useProfile.ts   # Profile management hook
│   │
│   ├── types/              # TypeScript type definitions
│   │   └── index.ts        # Shared types
│   │
│   ├── utils/              # Utility functions
│   │   ├── validation.ts   # Form validation
│   │   └── formatting.ts   # Data formatting
│   │
│   ├── App.tsx             # Main application component
│   ├── main.tsx            # Application entry point
│   └── index.css           # Global styles (Tailwind)
│
├── public/                 # Static assets
├── index.html             # HTML template
├── vite.config.ts         # Vite configuration
├── tailwind.config.js     # Tailwind CSS configuration
├── tsconfig.json          # TypeScript configuration
└── package.json           # Frontend dependencies
```

## Backend Structure

**Technology:** Node.js + Express + TypeScript + PostgreSQL + Redis

```
backend/
├── src/
│   ├── config/             # Configuration modules
│   │   ├── database.ts     # PostgreSQL connection pool
│   │   └── redis.ts        # Redis client
│   │
│   ├── middleware/         # Express middleware
│   │   ├── auth.ts         # JWT authentication middleware
│   │   ├── rateLimit.ts    # Rate limiting middleware
│   │   ├── errorHandler.ts # Global error handler
│   │   └── logger.ts       # Request logging middleware
│   │
│   ├── routes/             # API route handlers
│   │   ├── auth.ts         # /api/auth/* routes
│   │   ├── news.ts         # /api/news/* routes
│   │   ├── profile.ts      # /api/profile/* routes
│   │   ├── history.ts      # /api/history/* routes
│   │   └── social.ts       # /api/social/* routes
│   │
│   ├── services/           # Business logic layer
│   │   ├── authService.ts          # Authentication logic
│   │   ├── newsAggregationService.ts # News fetching & ranking
│   │   ├── profileService.ts       # Profile management
│   │   ├── historyService.ts       # Reading history
│   │   └── socialService.ts        # Social media integration
│   │
│   ├── types/              # TypeScript type definitions
│   │   └── index.ts        # Shared types
│   │
│   ├── utils/              # Utility functions
│   │   ├── logger.ts       # Logging utility
│   │   ├── errorCodes.ts   # Error code constants
│   │   └── validation.ts   # Input validation
│   │
│   └── index.ts            # Application entry point
│
├── migrations/             # Database migrations
│   ├── 001_initial_schema.sql
│   ├── 002_add_categories.sql
│   └── ...
│
├── .env.example           # Environment variables template
├── tsconfig.json          # TypeScript configuration
├── jest.config.js         # Jest test configuration
└── package.json           # Backend dependencies
```

## Database Schema

**Database:** PostgreSQL 15+

### Tables

1. **users** - User accounts
   - id, username, password_hash, bias_scale, created_at, updated_at

2. **categories** - News categories (10 predefined)
   - id, name, description, created_at

3. **user_categories** - User category selections
   - id, user_id, category_id, created_at

4. **news_sources** - News source configurations
   - id, name, url, api_endpoint, bias_classification, is_active, created_at

5. **articles** - Cached news articles
   - id, source_id, category_id, title, url, summary, engagement_score, published_at, fetched_at, created_at

6. **reading_history** - User reading history
   - id, user_id, article_id, viewed_at

7. **sessions** - User sessions
   - id, user_id, token, expires_at, created_at

8. **social_auth** - Social network authentication
   - id, user_id, network, access_token, refresh_token, token_expires_at, created_at, updated_at

## API Structure

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/validate` - Validate session

### News Endpoints
- `GET /api/news/feed` - Get personalized news feed
- `GET /api/news/categories` - List all categories
- `POST /api/news/refresh` - Trigger manual refresh

### Profile Endpoints
- `GET /api/profile` - Get user profile
- `PUT /api/profile/categories` - Update categories
- `PUT /api/profile/bias` - Update bias scale
- `PUT /api/profile/password` - Change password

### History Endpoints
- `POST /api/history/record` - Record article view
- `GET /api/history` - Get reading history
- `DELETE /api/history/:id` - Delete history entry
- `DELETE /api/history/all` - Clear all history

### Social Endpoints
- `POST /api/social/share` - Share article
- `POST /api/social/auth/:network` - Authenticate with social network
- `GET /api/social/status/:network` - Check auth status

## Development Stages

The project is implemented in 5 stages:

### Stage 1: Authentication and User Management ✓
- User registration and login
- Password security (bcrypt)
- Session management (JWT)
- Basic profile page
- Database setup

### Stage 2: News Aggregation and Display
- News source integration
- Category-based content retrieval
- Engagement-based ranking
- News feed UI

### Stage 3: Personalization Features
- Category selection during onboarding
- Category management in profile
- Political bias scale implementation
- Source filtering based on bias

### Stage 4: Reading History and Profile Enhancement
- Reading history tracking
- 30-day retention and cleanup
- History viewing and deletion
- Enhanced profile page

### Stage 5: Social Integration and Polish
- Bluesky integration
- Mastodon integration
- UI/UX refinements
- Performance optimization

## Configuration Files

### Root Level
- `package.json` - Workspace configuration
- `docker-compose.yml` - Database services
- `.env.example` - Environment template
- `.gitignore` - Git ignore rules

### Frontend
- `vite.config.ts` - Vite build configuration
- `tailwind.config.js` - Tailwind CSS configuration
- `tsconfig.json` - TypeScript configuration
- `postcss.config.js` - PostCSS configuration

### Backend
- `tsconfig.json` - TypeScript configuration
- `jest.config.js` - Jest test configuration
- `.pgmigrate.json` - Database migration configuration

## Key Dependencies

### Frontend
- **react** (18.2.0) - UI library
- **react-router-dom** (6.20.0) - Routing
- **axios** (1.6.2) - HTTP client
- **tailwindcss** (3.3.6) - CSS framework
- **vite** (5.0.8) - Build tool

### Backend
- **express** (4.18.2) - Web framework
- **pg** (8.11.3) - PostgreSQL client
- **redis** (4.6.11) - Redis client
- **bcrypt** (5.1.1) - Password hashing
- **jsonwebtoken** (9.0.2) - JWT tokens
- **node-cron** (3.0.3) - Scheduled tasks
- **axios** (1.6.2) - HTTP client for external APIs

## Testing Strategy

### Unit Tests
- Test specific examples and edge cases
- Located alongside source files (*.test.ts)
- Run with Jest

### Property-Based Tests
- Test universal properties across all inputs
- Use fast-check library
- Minimum 100 iterations per test
- Tagged with requirement references

### Integration Tests
- Test API endpoints end-to-end
- Use supertest for HTTP testing
- Mock external APIs

## Security Features

1. **Password Security**
   - bcrypt hashing (cost factor 12)
   - Complexity requirements enforced
   - Never stored in plaintext

2. **Authentication**
   - JWT tokens with 24-hour expiry
   - HTTP-only cookies (recommended)
   - Session invalidation on logout

3. **API Security**
   - CORS policies
   - Rate limiting (100 requests per 15 minutes)
   - Helmet.js security headers
   - Request logging

4. **Data Protection**
   - Environment variables for secrets
   - SQL injection prevention (parameterized queries)
   - Input validation and sanitization

## Performance Optimizations

1. **Caching**
   - Redis for news articles (1-hour TTL)
   - Redis for user profiles (5-minute TTL)

2. **Database**
   - Indexed columns for frequent queries
   - Connection pooling
   - Query optimization

3. **Frontend**
   - Code splitting
   - Lazy loading
   - React.memo for expensive components
   - Optimized bundle size

## Monitoring and Logging

1. **Application Logs**
   - Structured JSON logging
   - Log levels: debug, info, warn, error
   - Request/response logging

2. **Health Checks**
   - `/api/health` endpoint
   - Database connectivity check
   - Redis connectivity check

3. **Metrics** (Future)
   - Response times
   - Error rates
   - Active users
   - Popular categories

## Deployment

### Local Development
- Docker Compose for databases
- npm scripts for dev servers
- Hot reload enabled

### Production (Future)
- Docker containers
- Environment-based configuration
- HTTPS/TLS required
- Database migrations automated
- Monitoring and alerting

## Contributing Guidelines

1. Create feature branch from `main`
2. Follow TypeScript strict mode
3. Write tests for new features
4. Run linter before committing
5. Submit pull request for review
6. Ensure CI passes

## Resources

- [React Documentation](https://react.dev/)
- [Express Documentation](https://expressjs.com/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Redis Documentation](https://redis.io/docs/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Vite Documentation](https://vitejs.dev/)
