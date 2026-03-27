# Personalized News - Setup Guide

This guide will walk you through setting up the Personalized News application for local development.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** 18+ LTS ([Download](https://nodejs.org/))
- **npm** (comes with Node.js)
- **Docker Desktop** ([Download](https://www.docker.com/products/docker-desktop))
- **Git** ([Download](https://git-scm.com/downloads))

## Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd personalized-news
```

### 2. Install Dependencies

Install all dependencies for the monorepo:

```bash
npm run install:all
```

This will install dependencies for:
- Root workspace
- Frontend application
- Backend application

### 3. Set Up Environment Variables

#### Root Environment

```bash
cp .env.example .env
```

Edit `.env` if you need to change PostgreSQL credentials.

#### Backend Environment

```bash
cp backend/.env.example backend/.env
```

**Important:** Edit `backend/.env` and update the following:

1. **JWT_SECRET**: Change to a secure random string
   ```bash
   # Generate a secure secret (macOS/Linux):
   openssl rand -base64 32
   ```

2. **NEWS_API_KEY**: Get a free API key from [NewsAPI.org](https://newsapi.org/register)
   ```
   NEWS_API_KEY=your-actual-api-key-here
   ```

3. **Social Network Credentials** (optional, for Stage 5):
   - Bluesky: Create an app password at [bsky.app](https://bsky.app)
   - Mastodon: Register an application on your Mastodon instance

#### Frontend Environment

```bash
cp frontend/.env.example frontend/.env
```

The default values should work for local development.

### 4. Start Database Services

Start PostgreSQL and Redis using Docker Compose:

```bash
npm run docker:up
```

Verify the services are running:

```bash
docker ps
```

You should see:
- `personalized-news-db` (PostgreSQL)
- `personalized-news-redis` (Redis)

### 5. Run Database Migrations

```bash
cd backend
npm run migrate up
cd ..
```

This creates all necessary database tables and seeds initial data (10 news categories).

### 6. Start Development Servers

Open two terminal windows:

**Terminal 1 - Backend:**
```bash
npm run dev:backend
```

The backend API will start on http://localhost:5000

**Terminal 2 - Frontend:**
```bash
npm run dev:frontend
```

The frontend will start on http://localhost:3000

### 7. Verify Installation

1. Open http://localhost:3000 in your browser
2. Check the backend health endpoint: http://localhost:5000/api/health

You should see the Personalized News homepage!

## Development Workflow

### Running Tests

```bash
# Backend tests
cd backend
npm test

# Frontend tests (when implemented)
cd frontend
npm test
```

### Database Management

#### Create a New Migration

```bash
cd backend
npm run migrate create <migration-name>
```

#### Run Migrations

```bash
cd backend
npm run migrate up
```

#### Rollback Last Migration

```bash
cd backend
npm run migrate down
```

#### Access PostgreSQL Database

```bash
docker exec -it personalized-news-db psql -U postgres -d personalized_news
```

Useful PostgreSQL commands:
- `\dt` - List all tables
- `\d <table_name>` - Describe table structure
- `SELECT * FROM users;` - Query users table
- `\q` - Quit

#### Access Redis CLI

```bash
docker exec -it personalized-news-redis redis-cli
```

Useful Redis commands:
- `PING` - Test connection (should return PONG)
- `KEYS *` - List all keys
- `GET <key>` - Get value for key
- `FLUSHALL` - Clear all data (use with caution!)
- `exit` - Quit

### Docker Commands

```bash
# Start services
npm run docker:up

# Stop services
npm run docker:down

# View logs
npm run docker:logs

# Restart services
npm run docker:down && npm run docker:up
```

### Building for Production

```bash
# Build frontend
npm run build:frontend

# Build backend
npm run build:backend

# Build both
npm run build:frontend && npm run build:backend
```

## Project Structure

```
personalized-news/
├── frontend/                 # React frontend
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/           # Page components
│   │   ├── services/        # API service layer
│   │   ├── hooks/           # Custom React hooks
│   │   ├── types/           # TypeScript types
│   │   ├── utils/           # Utility functions
│   │   ├── App.tsx          # Main app component
│   │   └── main.tsx         # Entry point
│   ├── public/              # Static assets
│   └── package.json
│
├── backend/                  # Express backend
│   ├── src/
│   │   ├── config/          # Configuration (DB, Redis)
│   │   ├── middleware/      # Express middleware
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   ├── types/           # TypeScript types
│   │   ├── utils/           # Utilities (logger, errors)
│   │   └── index.ts         # Entry point
│   ├── migrations/          # Database migrations
│   └── package.json
│
├── docker-compose.yml        # Docker services
├── .env.example             # Root env template
└── README.md                # Main documentation
```

## Troubleshooting

### Port Already in Use

If you get port conflict errors:

**Frontend (port 3000):**
Edit `frontend/vite.config.ts` and change the port:
```typescript
server: {
  port: 3001, // Change to any available port
}
```

**Backend (port 5000):**
Edit `backend/.env` and change:
```
PORT=5001
```

Also update `frontend/vite.config.ts` proxy target and `frontend/.env`:
```
VITE_API_URL=http://localhost:5001
```

**PostgreSQL (port 5432) or Redis (port 6379):**
Edit `docker-compose.yml` and change the port mappings:
```yaml
ports:
  - "5433:5432"  # PostgreSQL
  - "6380:6379"  # Redis
```

Then update `backend/.env` connection strings accordingly.

### Database Connection Failed

1. Ensure Docker is running:
   ```bash
   docker ps
   ```

2. Check database logs:
   ```bash
   docker logs personalized-news-db
   ```

3. Restart database:
   ```bash
   npm run docker:down
   npm run docker:up
   ```

4. Verify connection string in `backend/.env` matches Docker settings

### Redis Connection Failed

1. Check Redis is running:
   ```bash
   docker ps | grep redis
   ```

2. Test Redis connection:
   ```bash
   docker exec -it personalized-news-redis redis-cli ping
   ```

3. Check Redis logs:
   ```bash
   docker logs personalized-news-redis
   ```

### Migration Errors

If migrations fail:

1. Check database is running
2. Verify `DATABASE_URL` in `backend/.env`
3. Check migration files in `backend/migrations/`
4. Try rolling back and re-running:
   ```bash
   cd backend
   npm run migrate down
   npm run migrate up
   ```

### Frontend Build Errors

1. Clear node_modules and reinstall:
   ```bash
   cd frontend
   rm -rf node_modules package-lock.json
   npm install
   ```

2. Check for TypeScript errors:
   ```bash
   npm run build
   ```

### Backend Build Errors

1. Clear build directory:
   ```bash
   cd backend
   rm -rf dist
   npm run build
   ```

2. Check TypeScript configuration in `tsconfig.json`

### API Key Issues

If you get news API errors:

1. Verify your NewsAPI key is valid at [NewsAPI.org](https://newsapi.org)
2. Check the key is correctly set in `backend/.env`
3. Ensure you haven't exceeded the free tier limits (100 requests/day)
4. Check backend logs for specific error messages

## Next Steps

Once your development environment is set up:

1. Review the [README.md](README.md) for architecture overview
2. Check the [tasks.md](.kiro/specs/personalized-news/tasks.md) for implementation stages
3. Read the [design.md](.kiro/specs/personalized-news/design.md) for detailed specifications
4. Start implementing Stage 1 tasks (Authentication and User Management)

## Getting Help

If you encounter issues not covered here:

1. Check the [README.md](README.md) troubleshooting section
2. Review Docker logs: `npm run docker:logs`
3. Check backend logs in the terminal running `npm run dev:backend`
4. Open an issue on the GitHub repository

## Development Tips

### Hot Reload

Both frontend and backend support hot reload:
- Frontend: Vite automatically reloads on file changes
- Backend: tsx watch mode restarts on file changes

### Database Inspection

Use a PostgreSQL client for easier database inspection:
- [pgAdmin](https://www.pgadmin.org/)
- [DBeaver](https://dbeaver.io/)
- [TablePlus](https://tableplus.com/)

Connection details:
- Host: localhost
- Port: 5432
- Database: personalized_news
- Username: postgres
- Password: postgres (or your custom password)

### Redis Inspection

Use a Redis client:
- [RedisInsight](https://redis.com/redis-enterprise/redis-insight/)
- [Medis](https://getmedis.com/)

Connection: redis://localhost:6379

### Code Quality

Before committing:

```bash
# Run linter
cd frontend && npm run lint
cd backend && npm run build

# Run tests
cd backend && npm test
```

## Environment Variables Reference

### Backend (.env)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| NODE_ENV | No | development | Environment mode |
| PORT | No | 5000 | Backend server port |
| FRONTEND_URL | No | http://localhost:3000 | Frontend URL for CORS |
| DATABASE_URL | Yes | - | PostgreSQL connection string |
| REDIS_URL | Yes | redis://localhost:6379 | Redis connection string |
| JWT_SECRET | Yes | - | Secret for JWT tokens |
| JWT_EXPIRY | No | 24h | Token expiration time |
| BCRYPT_ROUNDS | No | 12 | Bcrypt hashing rounds |
| NEWS_API_KEY | Yes | - | NewsAPI.org API key |
| NEWS_API_BASE_URL | No | https://newsapi.org/v2 | News API base URL |
| RATE_LIMIT_WINDOW_MS | No | 900000 | Rate limit window (15 min) |
| RATE_LIMIT_MAX_REQUESTS | No | 100 | Max requests per window |
| LOG_LEVEL | No | info | Logging level |
| LOG_FORMAT | No | json | Log format (json/text) |

### Frontend (.env)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| VITE_API_URL | No | http://localhost:5000 | Backend API URL |

## License

MIT
