import express, { Request, Response } from 'express';
import axios from 'axios';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// Twitch OAuth endpoints
router.get('/twitch', (req: Request, res: Response) => {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const redirectUri = process.env.TWITCH_REDIRECT_URI || 'http://localhost:3000/auth/twitch/callback';
  const scope = 'user:read:email';
  
  const authUrl = `https://id.twitch.tv/oauth2/authorize?` +
    `client_id=${clientId}&` +
    `redirect_uri=${encodeURIComponent(redirectUri)}&` +
    `response_type=code&` +
    `scope=${scope}`;

  res.redirect(authUrl);
});

router.get('/twitch/callback', async (req: Request, res: Response) => {
  try {
    const { code } = req.query;

    if (!code) {
      return res.status(400).json({ error: 'Authorization code missing' });
    }

    // Exchange code for access token
    const tokenResponse = await axios.post(
      'https://id.twitch.tv/oauth2/token',
      null,
      {
        params: {
          client_id: process.env.TWITCH_CLIENT_ID,
          client_secret: process.env.TWITCH_CLIENT_SECRET,
          code: code,
          grant_type: 'authorization_code',
          redirect_uri: process.env.TWITCH_REDIRECT_URI || 'http://localhost:3000/auth/twitch/callback',
        },
      }
    );

    const { access_token } = tokenResponse.data;

    // Get user info from Twitch
    const userResponse = await axios.get('https://api.twitch.tv/helix/users', {
      headers: {
        'Authorization': `Bearer ${access_token}`,
        'Client-Id': process.env.TWITCH_CLIENT_ID,
      },
    });

    const twitchUser = userResponse.data.data[0];

    // Find or create user
    let user = await prisma.user.findUnique({
      where: { twitchId: twitchUser.id },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          twitchId: twitchUser.id,
          twitchUsername: twitchUser.login,
          displayName: twitchUser.display_name,
          email: twitchUser.email,
          avatarUrl: twitchUser.profile_image_url,
        },
      });

      // Create default player for new user
      await prisma.player.create({
        data: {
          userId: user.id,
          name: twitchUser.display_name,
          level: 1,
          experience: 0,
          gold: 1000, // Starting gold
          tokens: 50, // Starting tokens
          power: 10,
          speed: 10,
          jump: 10,
          technique: 10,
          stamina: 10,
        },
      });
    } else {
      // Update user info
      await prisma.user.update({
        where: { id: user.id },
        data: {
          twitchUsername: twitchUser.login,
          displayName: twitchUser.display_name,
          avatarUrl: twitchUser.profile_image_url,
        },
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user.id,
        twitchId: user.twitchId,
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    // Redirect to frontend with token
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/auth/callback?token=${token}`);
  } catch (error: any) {
    console.error('Twitch auth error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

// Development mode: Create test user and login (only in development)
router.post('/dev/login', async (req: Request, res: Response) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Dev login not available in production' });
  }

  try {
    const { username } = req.body;
    const displayName = username || 'Dev User';
    const twitchId = `dev_${Date.now()}`;
    const twitchUsername = username || 'devuser';

    // Find or create dev user
    let user = await prisma.user.findFirst({
      where: { twitchUsername },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          twitchId,
          twitchUsername,
          displayName,
          email: `${twitchUsername}@dev.local`,
          avatarUrl: null,
        },
      });

      // Create default player for new user
      await prisma.player.create({
        data: {
          userId: user.id,
          name: displayName,
          level: 1,
          experience: 0,
          gold: 1000,
          tokens: 50,
          power: 10,
          speed: 10,
          jump: 10,
          technique: 10,
          stamina: 10,
        },
      });
    }

    // Fetch user with players
    const userWithPlayers = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        players: true,
      },
    });

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user.id,
        twitchId: user.twitchId,
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({
      token,
      user: userWithPlayers,
    });
  } catch (error: any) {
    console.error('Dev login error:', error);
    res.status(500).json({ error: 'Dev login failed' });
  }
});

router.get('/me', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'your-secret-key'
    ) as { userId: string };

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        players: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

export default router;

