import express, { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// Start a quick match
router.post('/quick', async (req: AuthRequest, res: Response) => {
  try {
    const { playerId } = req.body;

    const player = await prisma.player.findFirst({
      where: {
        id: playerId,
        userId: req.userId,
      },
      include: {
        equippedGear: true,
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    // Calculate total stats with gear bonuses
    const totalPower = player.power + player.equippedGear.reduce((sum, g) => sum + g.powerBonus, 0);
    const totalSpeed = player.speed + player.equippedGear.reduce((sum, g) => sum + g.speedBonus, 0);
    const totalJump = player.jump + player.equippedGear.reduce((sum, g) => sum + g.jumpBonus, 0);
    const totalTechnique = player.technique + player.equippedGear.reduce((sum, g) => sum + g.techniqueBonus, 0);
    const totalStamina = player.stamina + player.equippedGear.reduce((sum, g) => sum + g.staminaBonus, 0);

    const playerTotal = totalPower + totalSpeed + totalJump + totalTechnique + totalStamina;

    // Generate opponent (AI with similar stats)
    const opponentTotal = playerTotal * (0.8 + Math.random() * 0.4); // 80-120% of player stats

    // Simulate match (simplified)
    const playerScore = Math.floor(Math.random() * 25) + 15;
    const opponentScore = Math.floor(Math.random() * 25) + 15;
    const won = playerScore > opponentScore;

    // Calculate rewards
    const goldReward = won ? 100 : 50;
    const xpReward = won ? 50 : 25;

    const result = await prisma.$transaction(async (tx) => {
      // Create match record
      const match = await tx.match.create({
        data: {
          playerId,
          opponentId: null, // AI opponent
          playerScore,
          opponentScore,
          won,
          matchType: 'QUICK',
        },
      });

      // Update player
      const updatedPlayer = await tx.player.update({
        where: { id: playerId },
        data: {
          gold: { increment: goldReward },
          experience: { increment: xpReward },
          wins: won ? { increment: 1 } : undefined,
          losses: won ? undefined : { increment: 1 },
        },
      });

      // Check for level up
      const expForNextLevel = updatedPlayer.level * 100;
      if (updatedPlayer.experience >= expForNextLevel) {
        await tx.player.update({
          where: { id: playerId },
          data: {
            level: { increment: 1 },
            experience: { decrement: expForNextLevel },
            // Level up stat bonuses
            power: { increment: 2 },
            speed: { increment: 2 },
            jump: { increment: 2 },
            technique: { increment: 2 },
            stamina: { increment: 2 },
          },
        });
      }

      return { match, player: updatedPlayer, reward: { gold: goldReward, xp: xpReward } };
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to start match' });
  }
});

// Get match history
router.get('/history/:playerId', async (req: AuthRequest, res: Response) => {
  try {
    const { playerId } = req.params;
    const limit = parseInt(req.query.limit as string) || 20;

    const player = await prisma.player.findFirst({
      where: {
        id: playerId,
        userId: req.userId,
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    const matches = await prisma.match.findMany({
      where: { playerId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    res.json(matches);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch match history' });
  }
});

export default router;

