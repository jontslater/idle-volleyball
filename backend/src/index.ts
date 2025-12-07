import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import session from 'express-session';

import authRoutes from './routes/auth';
import playerRoutes from './routes/players';
import questRoutes from './routes/quests';
import gearRoutes from './routes/gear';
import teamRoutes from './routes/teams';
import matchRoutes from './routes/matches';
import trainingRoutes from './routes/training';
import queueRoutes, { setQueueService } from './routes/queue';
import { errorHandler } from './middleware/errorHandler';
import { authenticateToken } from './middleware/auth';
import { QueueService } from './services/QueueService';
import { TwitchCommandHandler } from './services/TwitchCommandHandler';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
});

const PORT = process.env.PORT || 5001;
const prisma = new PrismaClient();

// Initialize Queue Service
const queueService = new QueueService(prisma);
setQueueService(queueService);

// Initialize Twitch Command Handler (if configured)
let twitchHandler: TwitchCommandHandler | null = null;
if (process.env.TWITCH_BOT_USERNAME && process.env.TWITCH_OAUTH_TOKEN && process.env.TWITCH_CHANNELS) {
  twitchHandler = new TwitchCommandHandler(queueService, prisma, io);
  const channels = process.env.TWITCH_CHANNELS.split(',').map(c => c.trim());
  twitchHandler.connect({
    username: process.env.TWITCH_BOT_USERNAME,
    oauthToken: process.env.TWITCH_OAUTH_TOKEN,
    channels,
  }).catch(err => {
    console.error('Failed to connect to Twitch:', err);
  });
}

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'your-session-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  },
}));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/players', authenticateToken, playerRoutes);
app.use('/api/quests', authenticateToken, questRoutes);
app.use('/api/gear', authenticateToken, gearRoutes);
app.use('/api/teams', authenticateToken, teamRoutes);
app.use('/api/matches', authenticateToken, matchRoutes);
app.use('/api/training', authenticateToken, trainingRoutes);
app.use('/api/queue', authenticateToken, queueRoutes);

// Error handling
app.use(errorHandler);

// Socket.io for real-time features
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });

  // Join player room
  socket.on('join:player', (playerId: string) => {
    socket.join(`player:${playerId}`);
  });

  // Join team room
  socket.on('join:team', (teamId: string) => {
    socket.join(`team:${teamId}`);
  });

  // Join queue room for real-time updates
  socket.on('join:queue', () => {
    socket.join('queue:updates');
  });
});

// Make io available to routes
app.set('io', io);

httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
});

export { io };

