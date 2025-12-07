/**
 * Queue Management Routes
 * API endpoints for queue management
 */

import express, { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { QueueService } from '../services/QueueService';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// Get queue service instance (will be injected)
let queueService: QueueService | null = null;

export function setQueueService(service: QueueService): void {
  queueService = service;
}

// Get queue status
router.get('/status', (req: express.Request, res: Response) => {
  if (!queueService) {
    return res.status(503).json({ error: 'Queue service not initialized' });
  }

  const matchType = req.query.type as string | undefined;
  try {
    const status = queueService.getQueueStatus(
      matchType as any
    );
    res.json(status);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Join queue
router.post('/join', async (req: AuthRequest, res: Response) => {
  if (!queueService) {
    return res.status(503).json({ error: 'Queue service not initialized' });
  }

  try {
    const { matchType, playerId } = req.body;

    if (!matchType || !['1v1', '2v2', '3v3', '4v4', '5v5'].includes(matchType)) {
      return res.status(400).json({ error: 'Invalid match type' });
    }

    // Get user and player
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: {
        players: {
          where: { id: playerId },
        },
      },
    });

    if (!user || user.players.length === 0) {
      return res.status(404).json({ error: 'Player not found' });
    }

    const player = user.players[0];

    const result = await queueService.joinQueue(
      matchType,
      user.id,
      player.id,
      user.twitchUsername,
      user.displayName
    );

    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Leave queue
router.post('/leave', async (req: AuthRequest, res: Response) => {
  if (!queueService) {
    return res.status(503).json({ error: 'Queue service not initialized' });
  }

  try {
    const { playerId } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: {
        players: {
          where: { id: playerId },
        },
      },
    });

    if (!user || user.players.length === 0) {
      return res.status(404).json({ error: 'Player not found' });
    }

    const result = queueService.leaveQueue(user.players[0].id);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Check if player is in queue
router.get('/check/:playerId', async (req: AuthRequest, res: Response) => {
  if (!queueService) {
    return res.status(503).json({ error: 'Queue service not initialized' });
  }

  try {
    const { playerId } = req.params;

    // Verify player belongs to user
    const player = await prisma.player.findFirst({
      where: {
        id: playerId,
        userId: req.userId,
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    const inQueue = queueService.isPlayerInQueue(playerId);
    res.json(inQueue);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

