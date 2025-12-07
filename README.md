# Idle Volleyball Game

A free-to-play idle volleyball game where Twitch viewers can join streamers in competitive volleyball matches. Players train characters, upgrade gear, join teams, and compete in automated matches.

## Project Structure

```
idle-volleyball/
├── backend/          # Node.js/Express backend API
├── frontend/         # React/TypeScript web application
├── shared/           # Shared TypeScript types
└── docs/             # Documentation
```

## Tech Stack

### Backend
- Node.js + Express
- TypeScript
- PostgreSQL (with Prisma ORM)
- Socket.io (for real-time features)
- Twitch OAuth

### Frontend
- React + TypeScript
- Vite (build tool)
- React Router
- Socket.io Client
- Tailwind CSS (for styling)

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables (see `.env.example`)

4. Run database migrations:
```bash
npm run db:migrate
```

5. Start development server:
```bash
npm run dev
```

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables (see `.env.example`)

4. Start development server:
```bash
npm run dev
```

## Twitch App Setup

1. Go to [Twitch Developer Console](https://dev.twitch.tv/console)
2. Create a new application
3. Set OAuth Redirect URLs:
   - Development: `http://localhost:3000/auth/twitch/callback`
   - Production: `https://yourdomain.com/auth/twitch/callback`
4. Copy Client ID and Client Secret to `.env` files

## Environment Variables

See `.env.example` files in both `backend/` and `frontend/` directories for required environment variables.

## Development

- Backend runs on: `http://localhost:5000`
- Frontend runs on: `http://localhost:3000`

## Features

- ✅ Twitch OAuth Authentication
- ✅ Player Management
- ✅ Character Stats & Training
- ✅ Gear System
- ✅ Quest System
- ✅ Team System
- ✅ Idle Match System
- 🚧 Battle Pass (Coming Soon)
- 🚧 Tournaments (Coming Soon)

