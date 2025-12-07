# Quick Start Guide

This guide will help you get the Idle Volleyball game up and running locally.

## Prerequisites

Before you begin, make sure you have the following installed:

- **Node.js** 18+ ([Download](https://nodejs.org/))
- **PostgreSQL** 14+ ([Download](https://www.postgresql.org/download/))
- **npm** or **yarn** (comes with Node.js)

## Step 1: Clone/Setup Project

If you haven't already, navigate to the project directory:

```bash
cd idle-volleyball
```

## Step 2: Install Dependencies

Install dependencies for both backend and frontend:

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

Or use the convenience script:

```bash
npm run install:all
```

## Step 3: Set Up Database

1. Create a PostgreSQL database:

```bash
createdb idle_volleyball
```

Or using psql:

```sql
CREATE DATABASE idle_volleyball;
```

2. Configure database connection in `backend/.env`:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/idle_volleyball?schema=public"
```

Replace `username` and `password` with your PostgreSQL credentials.

## Step 4: Run Database Migrations

```bash
cd backend
npm run db:generate
npm run db:migrate
```

This will create all the necessary database tables.

## Step 5: Set Up Twitch OAuth

1. Follow the guide in `docs/TWITCH_SETUP.md` to create a Twitch application
2. Add your Twitch credentials to `backend/.env`:

```env
TWITCH_CLIENT_ID=your-client-id
TWITCH_CLIENT_SECRET=your-client-secret
TWITCH_REDIRECT_URI=http://localhost:3000/auth/twitch/callback
```

3. Add Client ID to `frontend/.env`:

```env
VITE_TWITCH_CLIENT_ID=your-client-id
```

## Step 6: Configure Environment Variables

### Backend (`backend/.env`)

Copy the example file and fill in your values:

```bash
cd backend
cp .env.example .env
```

Required variables:
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - A random secret string for JWT tokens
- `SESSION_SECRET` - A random secret string for sessions
- `TWITCH_CLIENT_ID` - Your Twitch app Client ID
- `TWITCH_CLIENT_SECRET` - Your Twitch app Client Secret
- `TWITCH_REDIRECT_URI` - OAuth redirect URI
- `FRONTEND_URL` - Frontend URL (default: http://localhost:3000)

### Frontend (`frontend/.env`)

Copy the example file:

```bash
cd frontend
cp .env.example .env
```

Required variables:
- `VITE_API_URL` - Backend API URL (default: http://localhost:5000)
- `VITE_TWITCH_CLIENT_ID` - Your Twitch app Client ID

## Step 7: Start Development Servers

### Option 1: Run Both Servers Together

From the root directory:

```bash
npm run dev
```

This will start both backend (port 5000) and frontend (port 3000) simultaneously.

### Option 2: Run Servers Separately

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

## Step 8: Access the Application

1. Open your browser and navigate to: `http://localhost:3000`
2. Click "Login with Twitch"
3. Authorize the application
4. You'll be redirected back and logged in!

## Troubleshooting

### Database Connection Issues

- Make sure PostgreSQL is running: `pg_isready`
- Verify your `DATABASE_URL` is correct
- Check that the database exists: `psql -l | grep idle_volleyball`

### Port Already in Use

- Backend default port: 5000
- Frontend default port: 3000
- Change ports in `.env` files or kill processes using those ports

### Twitch OAuth Not Working

- Verify redirect URI matches exactly in Twitch app settings
- Check that `TWITCH_CLIENT_ID` and `TWITCH_CLIENT_SECRET` are correct
- Ensure you're using `http://localhost:3000` (not `https://`)

### Module Not Found Errors

- Run `npm install` in both `backend/` and `frontend/` directories
- Delete `node_modules` and reinstall if issues persist

## Next Steps

- Check out the API routes in `backend/src/routes/`
- Explore the frontend components in `frontend/src/`
- Read the feature design document for game mechanics
- Set up database seeding (coming soon)

## Development Tips

- Use `npm run db:studio` in the backend directory to view your database with Prisma Studio
- Backend auto-reloads on file changes (using `tsx watch`)
- Frontend hot-reloads automatically (Vite)
- Check browser console and terminal for error messages

## Building for Production

```bash
# Build both
npm run build

# Or separately
cd backend && npm run build
cd ../frontend && npm run build
```

Production builds will be in:
- Backend: `backend/dist/`
- Frontend: `frontend/dist/`

