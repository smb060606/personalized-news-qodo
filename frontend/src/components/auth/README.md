# Authentication Components

This directory contains the frontend authentication components for the Personalized News application.

## Components

### RegisterForm
- **Location**: `RegisterForm.tsx`
- **Purpose**: User registration with category selection
- **Features**:
  - Username and password input fields
  - Real-time password complexity validation with visual feedback
  - 10 category checkboxes for news preference selection
  - Form validation and error handling
  - Automatic redirect to news feed on successful registration
- **Requirements**: 1.1, 1.3, 1.4, 1.6

### LoginForm
- **Location**: `LoginForm.tsx`
- **Purpose**: User authentication
- **Features**:
  - Username and password input fields
  - Form validation and error handling
  - JWT token storage in localStorage
  - Automatic redirect to news feed on successful login
- **Requirements**: 2.1, 2.2

### ProtectedRoute
- **Location**: `ProtectedRoute.tsx`
- **Purpose**: Route guard for authenticated pages
- **Features**:
  - JWT token validation with backend
  - Automatic redirect to login if not authenticated
  - Graceful handling of token expiry
  - Loading state during validation
- **Requirements**: 2.2, 2.5

## Usage

### Importing Components

```typescript
import { LoginForm, RegisterForm, ProtectedRoute } from '../components/auth';
```

### Using ProtectedRoute

```typescript
<Route
  path="/feed"
  element={
    <ProtectedRoute>
      <NewsFeedPage />
    </ProtectedRoute>
  }
/>
```

## Password Complexity Requirements

Passwords must meet the following criteria:
- Minimum 8 characters
- At least one uppercase letter (A-Z)
- At least one lowercase letter (a-z)
- At least one number (0-9)

Visual feedback is provided in real-time as users type their password.

## API Integration

All components use the centralized `api` service from `services/api.ts` which:
- Automatically adds JWT tokens to requests
- Handles 401 errors by redirecting to login
- Provides consistent error handling

## Token Storage

JWT tokens are stored in `localStorage` with the key `token`. The API service automatically:
- Adds the token to the `Authorization` header for all requests
- Removes the token and redirects to login on 401 errors
