# Personalized News

A full-stack SaaS web application that aggregates news content from public sources and delivers personalized feeds based on user preferences. Users can control political bias, select news categories, track reading history, and share articles on social media.

## Architecture Overview

### Technology Stack

**Frontend:**
- React 18+ with TypeScript
- Vite for build tooling
- Tailwind CSS for styling
- React Router for navigation
- Axios for HTTP requests

**Backend:**
- Node.js 18+ with TypeScript
- Express.js 4.x REST API
- JWT authentication with bcrypt password hashing
- node-cron for scheduled tasks
- PostgreSQL 15+ for data storage
- Redis for caching

**Infrastructure:**
- Docker & Docker Compose for local development
- Environment-based configuration

### System Architecture

```
┌─────────────────┐
│   React SPA     │
│   (Frontend)    │
└────────┬────────┘
         │ HTTPS
         ▼
┌─────────────────┐
│  Express API    │
│   (Backend)     │
└────┬────────┬───┘
     │        │
     ▼        ▼
┌─────────┐ ┌──────┐
│PostgreSQL│ │Redis │
└─────────┘ └──────┘
```

## Features

- **User Authentication**: Secure registration and login with JWT tokens
- **News Aggregation**: Automated fetching from multiple public news sources
- **Category Selection**: Choose from 10 news categories (Technology, Sports, Politics, etc.)
- **Political Bias Control**: Adjust news source distribution from 0% (left) to 100% (right)
- **Reading History**: Track articles read in the last 30 days
- **Social Sharing**: Share articles to Bluesky and Mastodon
- **Engagement-Based Ranking**: Articles ranked by popularity metrics

## Getting Started

### Prerequisites

- Node.js 18+ LTS
- Docker and Docker Compose
- npm or yarn package manager

### Installation

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd personalized-news
   ```

2. **Install dependencies:**
   ```bash
   npm run install:all
   ```

3. **Set up environment variables:**
   
   Copy the environment templates:
   ```bash
   cp .env.example .env
   cp backend/.env.example backend/.env
   ```
   
   Update `backend/.env` with your configuration:
   - Set a secure `JWT_SECRET`
   - Add your `NEWS_API_KEY` (get one from [NewsAPI.org](https://newsapi.org))
   - Configure social network credentials if using sharing features

4. **Start the database services:**
   ```bash
   npm run docker:up
   ```
   
   This starts PostgreSQL and Redis containers.

5. **Run database migrations:**
   ```bash
   cd backend
   npm run migrate up
   ```

6. **Start the development servers:**
   
   In separate terminals:
   
   ```bash
   # Terminal 1 - Backend
   npm run dev:backend
   
   # Terminal 2 - Frontend
   npm run dev:frontend
   ```

7. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - API Health Check: http://localhost:5000/api/health

## Project Structure

```
personalized-news/
├── frontend/                 # React frontend application
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/           # Page components
│   │   ├── services/        # API service layer
│   │   ├── hooks/           # Custom React hooks
│   │   ├── types/           # TypeScript type definitions
│   │   └── utils/           # Utility functions
│   ├── public/              # Static assets
│   └── package.json
│
├── backend/                  # Express backend application
│   ├── src/
│   │   ├── config/          # Configuration files
│   │   ├── middleware/      # Express middleware
│   │   ├── routes/          # API route handlers
│   │   ├── services/        # Business logic services
│   │   └── utils/           # Utility functions
│   ├── migrations/          # Database migrations
│   └── package.json
│
├── docker-compose.yml        # Docker services configuration
├── .env.example             # Root environment template
└── README.md                # This file
```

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

```bash
# Create a new migration
cd backend
npm run migrate create <migration-name>

# Run migrations
npm run migrate up

# Rollback migrations
npm run migrate down
```

### Docker Commands

```bash
# Start services
npm run docker:up

# Stop services
npm run docker:down

# View logs
npm run docker:logs

# Access PostgreSQL
docker exec -it personalized-news-db psql -U postgres -d personalized_news

# Access Redis CLI
docker exec -it personalized-news-redis redis-cli
```

## API Documentation

### Authentication Endpoints

- `POST /api/auth/register` - Create new user account
- `POST /api/auth/login` - Authenticate user
- `POST /api/auth/logout` - Terminate session
- `GET /api/auth/validate` - Validate current session

### News Endpoints

- `GET /api/news/feed` - Get personalized news feed
- `GET /api/news/categories` - List available categories
- `POST /api/news/refresh` - Trigger manual refresh

### Profile Endpoints

- `GET /api/profile` - Get user profile
- `PUT /api/profile/categories` - Update category preferences
- `PUT /api/profile/bias` - Update bias scale
- `PUT /api/profile/password` - Change password

### History Endpoints

- `POST /api/history/record` - Record article view
- `GET /api/history` - Get reading history
- `DELETE /api/history/:id` - Delete specific entry
- `DELETE /api/history/all` - Clear all history

### Social Endpoints

- `POST /api/social/share` - Share article to social network
- `POST /api/social/auth/:network` - Authenticate with social network
- `GET /api/social/status/:network` - Check authentication status

## Environment Variables

### Backend (.env)

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `development` |
| `PORT` | Backend server port | `5000` |
| `DATABASE_URL` | PostgreSQL connection string | See .env.example |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `JWT_SECRET` | Secret key for JWT tokens | Required |
| `JWT_EXPIRY` | Token expiration time | `24h` |
| `NEWS_API_KEY` | NewsAPI.org API key | Required |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | `100` |

## Deployment

### Production Build

```bash
# Build frontend
npm run build:frontend

# Build backend
npm run build:backend
```

### Docker Deployment

The application can be deployed using Docker containers. Update the `docker-compose.yml` for production settings:

- Use production database credentials
- Set secure JWT secrets
- Configure proper CORS origins
- Enable HTTPS/TLS
- Set up proper logging

## Development Stages

The project is developed in 5 stages:

1. **Stage 1**: Authentication and User Management ✓
2. **Stage 2**: News Aggregation and Display
3. **Stage 3**: Personalization Features
4. **Stage 4**: Reading History and Profile Enhancement
5. **Stage 5**: Social Integration and Polish

## Contributing

1. Create a feature branch from `main`
2. Implement your changes with tests
3. Submit a pull request for review
4. Ensure all tests pass and code follows style guidelines

## Security Considerations

- Passwords are hashed using bcrypt with cost factor 12
- JWT tokens stored in HTTP-only cookies
- CORS policies restrict unauthorized access
- Rate limiting prevents abuse
- All authentication attempts are logged
- Environment variables for sensitive data

## Troubleshooting

### Database Connection Issues

```bash
# Check if PostgreSQL is running
docker ps | grep personalized-news-db

# View database logs
docker logs personalized-news-db

# Restart database
npm run docker:down && npm run docker:up
```

### Redis Connection Issues

```bash
# Check if Redis is running
docker ps | grep personalized-news-redis

# Test Redis connection
docker exec -it personalized-news-redis redis-cli ping
```

### Port Conflicts

If ports 3000, 5000, 5432, or 6379 are already in use, update the port numbers in:
- `frontend/vite.config.ts` (frontend port)
- `backend/.env` (backend port)
- `docker-compose.yml` (database ports)

## License

MIT

## Support

For issues and questions, please open an issue on the GitHub repository.
