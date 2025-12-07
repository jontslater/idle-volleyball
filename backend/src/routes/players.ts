import express, { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// Get all players for authenticated user
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const players = await prisma.player.findMany({
      where: { userId: req.userId },
      include: {
        equippedGear: true,
        team: {
          include: {
            players: true,
          },
        },
      },
    });

    res.json(players);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch players' });
  }
});

// Get specific player
router.get('/:playerId', async (req: AuthRequest, res: Response) => {
  try {
    const player = await prisma.player.findFirst({
      where: {
        id: req.params.playerId,
        userId: req.userId,
      },
      include: {
        equippedGear: true,
        team: {
          include: {
            players: true,
          },
        },
        inventory: true,
        trainings: {
          where: {
            isCompleted: false,
          },
        },
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    res.json(player);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch player' });
  }
});

// Create new player
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Player name required' });
    }

    const player = await prisma.player.create({
      data: {
        userId: req.userId!,
        name,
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

    res.status(201).json(player);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create player' });
  }
});

// Update player stats (from training, level ups, etc.)
router.patch('/:playerId/stats', async (req: AuthRequest, res: Response) => {
  try {
    const { playerId } = req.params;
    const updates = req.body;

    const player = await prisma.player.findFirst({
      where: {
        id: playerId,
        userId: req.userId,
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    const updatedPlayer = await prisma.player.update({
      where: { id: playerId },
      data: updates,
    });

    res.json(updatedPlayer);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update player stats' });
  }
});

export default router;

