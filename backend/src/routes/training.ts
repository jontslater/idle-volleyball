import express, { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// Start training
router.post('/start', async (req: AuthRequest, res: Response) => {
  try {
    const { playerId, statType, duration, speedUpTokens } = req.body;

    const player = await prisma.player.findFirst({
      where: {
        id: playerId,
        userId: req.userId,
      },
      include: {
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

    // Check if player has enough training slots (default 1, can be expanded)
    const maxSlots = 1; // TODO: Get from player settings/premium features
    if (player.trainings.length >= maxSlots) {
      return res.status(400).json({ error: 'No available training slots' });
    }

    // Calculate training cost
    const baseCost = 100;
    const statLevel = player[statType.toLowerCase() as keyof typeof player] as number;
    const trainingCost = baseCost * statLevel;

    if (player.gold < trainingCost) {
      return res.status(400).json({ error: 'Insufficient gold' });
    }

    // Calculate duration reduction from tokens
    let actualDuration = duration;
    if (speedUpTokens > 0) {
      if (player.tokens < speedUpTokens) {
        return res.status(400).json({ error: 'Insufficient tokens' });
      }
      // Each token reduces duration by 10%
      const reduction = Math.min(speedUpTokens * 0.1, 0.9); // Max 90% reduction
      actualDuration = duration * (1 - reduction);
    }

    const startTime = new Date();
    const endTime = new Date(startTime.getTime() + actualDuration * 60 * 60 * 1000);

    const result = await prisma.$transaction(async (tx) => {
      // Create training
      const training = await tx.training.create({
        data: {
          playerId,
          statType: statType.toUpperCase(),
          duration: actualDuration,
          startTime,
          endTime,
          speedUpTokens: speedUpTokens || 0,
        },
      });

      // Deduct costs
      await tx.player.update({
        where: { id: playerId },
        data: {
          gold: { decrement: trainingCost },
          tokens: speedUpTokens > 0 ? { decrement: speedUpTokens } : undefined,
        },
      });

      return training;
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to start training' });
  }
});

// Complete training (check and apply stat bonuses)
router.post('/complete/:trainingId', async (req: AuthRequest, res: Response) => {
  try {
    const { trainingId } = req.params;

    const training = await prisma.training.findUnique({
      where: { id: trainingId },
      include: { player: true },
    });

    if (!training) {
      return res.status(404).json({ error: 'Training not found' });
    }

    if (training.player.userId !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    if (training.isCompleted) {
      return res.status(400).json({ error: 'Training already completed' });
    }

    const now = new Date();
    if (now < training.endTime) {
      return res.status(400).json({ error: 'Training not yet complete' });
    }

    // Calculate stat bonus (based on duration and stat level)
    const statLevel = training.player[training.statType.toLowerCase() as keyof typeof training.player] as number;
    const bonus = Math.floor(training.duration * (1 + statLevel / 10));

    const result = await prisma.$transaction(async (tx) => {
      // Update training status
      await tx.training.update({
        where: { id: trainingId },
        data: { isCompleted: true },
      });

      // Apply stat bonus
      const statField = training.statType.toLowerCase() as 'power' | 'speed' | 'jump' | 'technique' | 'stamina';
      const updatedPlayer = await tx.player.update({
        where: { id: training.playerId },
        data: {
          [statField]: { increment: bonus },
        },
      });

      return { player: updatedPlayer, bonus };
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to complete training' });
  }
});

// Get active trainings
router.get('/active/:playerId', async (req: AuthRequest, res: Response) => {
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

    const trainings = await prisma.training.findMany({
      where: {
        playerId,
        isCompleted: false,
      },
      orderBy: {
        endTime: 'asc',
      },
    });

    res.json(trainings);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch active trainings' });
  }
});

export default router;

