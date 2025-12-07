import express, { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// Get player's inventory
router.get('/inventory/:playerId', async (req: AuthRequest, res: Response) => {
  try {
    const { playerId } = req.params;

    const player = await prisma.player.findFirst({
      where: {
        id: playerId,
        userId: req.userId,
      },
      include: {
        inventory: true,
        equippedGear: true,
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    res.json({
      inventory: player.inventory,
      equipped: player.equippedGear,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch inventory' });
  }
});

// Purchase gear
router.post('/purchase', async (req: AuthRequest, res: Response) => {
  try {
    const { playerId, gearTemplateId, currency } = req.body;

    const player = await prisma.player.findFirst({
      where: {
        id: playerId,
        userId: req.userId,
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    const gearTemplate = await prisma.gearTemplate.findUnique({
      where: { id: gearTemplateId },
    });

    if (!gearTemplate) {
      return res.status(404).json({ error: 'Gear template not found' });
    }

    const cost = currency === 'tokens' ? gearTemplate.tokenCost : gearTemplate.goldCost;

    if (currency === 'tokens' && player.tokens < cost!) {
      return res.status(400).json({ error: 'Insufficient tokens' });
    }

    if (currency === 'gold' && player.gold < cost!) {
      return res.status(400).json({ error: 'Insufficient gold' });
    }

    const result = await prisma.$transaction(async (tx) => {
      // Create gear instance
      const gear = await tx.gear.create({
        data: {
          playerId,
          gearTemplateId,
          level: 1,
          powerBonus: gearTemplate.basePower,
          speedBonus: gearTemplate.baseSpeed,
          jumpBonus: gearTemplate.baseJump,
          techniqueBonus: gearTemplate.baseTechnique,
          staminaBonus: gearTemplate.baseStamina,
        },
      });

      // Deduct currency
      await tx.player.update({
        where: { id: playerId },
        data: currency === 'tokens'
          ? { tokens: { decrement: cost! } }
          : { gold: { decrement: cost! } },
      });

      return gear;
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to purchase gear' });
  }
});

// Equip gear
router.post('/equip', async (req: AuthRequest, res: Response) => {
  try {
    const { playerId, gearId, slot } = req.body;

    const player = await prisma.player.findFirst({
      where: {
        id: playerId,
        userId: req.userId,
      },
      include: {
        inventory: true,
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    const gear = player.inventory.find((g) => g.id === gearId);
    if (!gear) {
      return res.status(404).json({ error: 'Gear not found in inventory' });
    }

    // Unequip gear in same slot if exists
    const existingGear = await prisma.gear.findFirst({
      where: {
        playerId,
        equippedSlot: slot,
        isEquipped: true,
      },
    });

    const result = await prisma.$transaction(async (tx) => {
      if (existingGear) {
        await tx.gear.update({
          where: { id: existingGear.id },
          data: { isEquipped: false, equippedSlot: null },
        });
      }

      const updatedGear = await tx.gear.update({
        where: { id: gearId },
        data: { isEquipped: true, equippedSlot: slot },
      });

      return updatedGear;
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to equip gear' });
  }
});

// Upgrade gear
router.post('/upgrade', async (req: AuthRequest, res: Response) => {
  try {
    const { playerId, gearId } = req.body;

    const player = await prisma.player.findFirst({
      where: {
        id: playerId,
        userId: req.userId,
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    const gear = await prisma.gear.findFirst({
      where: {
        id: gearId,
        playerId,
      },
      include: {
        template: true,
      },
    });

    if (!gear) {
      return res.status(404).json({ error: 'Gear not found' });
    }

    // Calculate upgrade cost (scales with level)
    const upgradeCost = gear.level * 100;

    if (player.gold < upgradeCost) {
      return res.status(400).json({ error: 'Insufficient gold' });
    }

    const result = await prisma.$transaction(async (tx) => {
      // Upgrade gear
      const upgradeMultiplier = 1.1; // 10% increase per level
      const updatedGear = await tx.gear.update({
        where: { id: gearId },
        data: {
          level: { increment: 1 },
          powerBonus: Math.floor(gear.powerBonus * upgradeMultiplier),
          speedBonus: Math.floor(gear.speedBonus * upgradeMultiplier),
          jumpBonus: Math.floor(gear.jumpBonus * upgradeMultiplier),
          techniqueBonus: Math.floor(gear.techniqueBonus * upgradeMultiplier),
          staminaBonus: Math.floor(gear.staminaBonus * upgradeMultiplier),
        },
      });

      // Deduct gold
      await tx.player.update({
        where: { id: playerId },
        data: { gold: { decrement: upgradeCost } },
      });

      return updatedGear;
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to upgrade gear' });
  }
});

export default router;

