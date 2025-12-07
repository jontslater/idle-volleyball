import express, { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// Get all quests for a player
router.get('/:playerId', async (req: AuthRequest, res: Response) => {
  try {
    const { playerId } = req.params;

    const player = await prisma.player.findFirst({
      where: {
        id: playerId,
        userId: req.userId,
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    const quests = await prisma.quest.findMany({
      where: {
        playerId,
        OR: [
          { status: 'ACTIVE' },
          { status: 'COMPLETED' },
        ],
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json(quests);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch quests' });
  }
});

// Complete a quest
router.post('/:questId/complete', async (req: AuthRequest, res: Response) => {
  try {
    const { questId } = req.params;

    const quest = await prisma.quest.findUnique({
      where: { id: questId },
      include: { player: true },
    });

    if (!quest) {
      return res.status(404).json({ error: 'Quest not found' });
    }

    if (quest.player.userId !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    if (quest.status !== 'ACTIVE') {
      return res.status(400).json({ error: 'Quest is not active' });
    }

    // Check if quest requirements are met
    // This would be implemented based on quest type
    // For now, we'll assume requirements are checked client-side

    // Update quest status and reward player
    const result = await prisma.$transaction(async (tx) => {
      const updatedQuest = await tx.quest.update({
        where: { id: questId },
        data: { status: 'COMPLETED', completedAt: new Date() },
      });

      const updatedPlayer = await tx.player.update({
        where: { id: quest.playerId },
        data: {
          gold: { increment: quest.goldReward },
          tokens: { increment: quest.tokenReward },
        },
      });

      return { quest: updatedQuest, player: updatedPlayer };
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to complete quest' });
  }
});

// Claim daily login reward
router.post('/daily-login/:playerId', async (req: AuthRequest, res: Response) => {
  try {
    const { playerId } = req.params;

    const player = await prisma.player.findFirst({
      where: {
        id: playerId,
        userId: req.userId,
      },
      include: {
        dailyLogin: {
          orderBy: { loginDate: 'desc' },
          take: 1,
        },
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const lastLogin = player.dailyLogin[0];
    const lastLoginDate = lastLogin ? new Date(lastLogin.loginDate) : null;
    lastLoginDate?.setHours(0, 0, 0, 0);

    // Check if already claimed today
    if (lastLoginDate && lastLoginDate.getTime() === today.getTime()) {
      return res.status(400).json({ error: 'Daily reward already claimed' });
    }

    // Calculate streak
    const streak = lastLoginDate && 
      lastLoginDate.getTime() === today.getTime() - 24 * 60 * 60 * 1000
      ? (lastLogin?.streak || 0) + 1
      : 1;

    // Calculate rewards based on streak
    const goldReward = 100 * streak;
    const tokenReward = Math.min(10 + streak * 2, 50); // Cap at 50 tokens

    const result = await prisma.$transaction(async (tx) => {
      await tx.dailyLogin.create({
        data: {
          playerId,
          loginDate: today,
          streak,
          goldReward,
          tokenReward,
        },
      });

      const updatedPlayer = await tx.player.update({
        where: { id: playerId },
        data: {
          gold: { increment: goldReward },
          tokens: { increment: tokenReward },
        },
      });

      return updatedPlayer;
    });

    res.json({
      player: result,
      reward: { gold: goldReward, tokens: tokenReward, streak },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to claim daily reward' });
  }
});

export default router;

