import express, { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// Get all teams
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const teams = await prisma.team.findMany({
      include: {
        players: true,
        leader: true,
      },
      orderBy: {
        level: 'desc',
      },
    });

    res.json(teams);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch teams' });
  }
});

// Get specific team
router.get('/:teamId', async (req: AuthRequest, res: Response) => {
  try {
    const team = await prisma.team.findUnique({
      where: { id: req.params.teamId },
      include: {
        players: {
          include: {
            equippedGear: true,
          },
        },
        leader: true,
      },
    });

    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    res.json(team);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch team' });
  }
});

// Create team
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { name, playerId } = req.body;

    if (!name || !playerId) {
      return res.status(400).json({ error: 'Team name and player ID required' });
    }

    const player = await prisma.player.findFirst({
      where: {
        id: playerId,
        userId: req.userId,
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    if (player.teamId) {
      return res.status(400).json({ error: 'Player is already in a team' });
    }

    const team = await prisma.team.create({
      data: {
        name,
        leaderId: playerId,
        players: {
          connect: { id: playerId },
        },
      },
      include: {
        players: true,
        leader: true,
      },
    });

    res.status(201).json(team);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create team' });
  }
});

// Join team
router.post('/:teamId/join', async (req: AuthRequest, res: Response) => {
  try {
    const { teamId } = req.params;
    const { playerId } = req.body;

    const player = await prisma.player.findFirst({
      where: {
        id: playerId,
        userId: req.userId,
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    if (player.teamId) {
      return res.status(400).json({ error: 'Player is already in a team' });
    }

    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: { players: true },
    });

    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    if (team.players.length >= 10) {
      return res.status(400).json({ error: 'Team is full' });
    }

    const updatedPlayer = await prisma.player.update({
      where: { id: playerId },
      data: { teamId },
    });

    res.json(updatedPlayer);
  } catch (error) {
    res.status(500).json({ error: 'Failed to join team' });
  }
});

// Leave team
router.post('/:teamId/leave', async (req: AuthRequest, res: Response) => {
  try {
    const { teamId } = req.params;
    const { playerId } = req.body;

    const player = await prisma.player.findFirst({
      where: {
        id: playerId,
        userId: req.userId,
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    if (player.teamId !== teamId) {
      return res.status(400).json({ error: 'Player is not in this team' });
    }

    const team = await prisma.team.findUnique({
      where: { id: teamId },
    });

    if (team?.leaderId === playerId) {
      return res.status(400).json({ error: 'Team leader cannot leave. Transfer leadership first.' });
    }

    const updatedPlayer = await prisma.player.update({
      where: { id: playerId },
      data: { teamId: null },
    });

    res.json(updatedPlayer);
  } catch (error) {
    res.status(500).json({ error: 'Failed to leave team' });
  }
});

export default router;

