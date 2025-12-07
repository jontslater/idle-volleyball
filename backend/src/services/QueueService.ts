/**
 * Matchmaking Queue Service
 * Manages queues for different match types (1v1, 2v2, 3v3, 4v4, 5v5)
 */

import { EventEmitter } from 'events';
import { PrismaClient } from '@prisma/client';

export type MatchType = '1v1' | '2v2' | '3v3' | '4v4' | '5v5';

export interface QueuedPlayer {
  userId: string;
  playerId: string;
  twitchUsername: string;
  displayName: string;
  joinedAt: Date;
  stats: {
    power: number;
    speed: number;
    jump: number;
    technique: number;
    stamina: number;
  };
}

export interface MatchQueue {
  matchType: MatchType;
  players: QueuedPlayer[];
  createdAt: Date;
  maxPlayers: number;
}

export interface MatchResult {
  matchId: string;
  teamA: QueuedPlayer[];
  teamB: QueuedPlayer[];
  matchType: MatchType;
}

export class QueueService extends EventEmitter {
  private queues: Map<MatchType, MatchQueue> = new Map();
  private prisma: PrismaClient;
  private playersInQueue: Set<string> = new Set(); // Track playerIds to prevent duplicate joins

  constructor(prisma: PrismaClient) {
    super();
    this.prisma = prisma;
    this.initializeQueues();
  }

  /**
   * Initialize empty queues for all match types
   */
  private initializeQueues(): void {
    const matchTypes: MatchType[] = ['1v1', '2v2', '3v3', '4v4', '5v5'];
    matchTypes.forEach(type => {
      const playersPerTeam = parseInt(type[0]);
      this.queues.set(type, {
        matchType: type,
        players: [],
        createdAt: new Date(),
        maxPlayers: playersPerTeam * 2,
      });
    });
  }

  /**
   * Join a queue
   */
  async joinQueue(
    matchType: MatchType,
    userId: string,
    playerId: string,
    twitchUsername: string,
    displayName: string
  ): Promise<{ success: boolean; message: string; matchResult?: MatchResult }> {
    // Check if player is already in a queue
    if (this.playersInQueue.has(playerId)) {
      return {
        success: false,
        message: 'You are already in a queue!',
      };
    }

    const queue = this.queues.get(matchType);
    if (!queue) {
      return {
        success: false,
        message: `Invalid match type: ${matchType}`,
      };
    }

    // Get player stats
    const player = await this.prisma.player.findUnique({
      where: { id: playerId },
      include: { equippedGear: true },
    });

    if (!player) {
      return {
        success: false,
        message: 'Player not found',
      };
    }

    // Calculate total stats with gear
    const stats = {
      power: player.power + player.equippedGear.reduce((sum, g) => sum + g.powerBonus, 0),
      speed: player.speed + player.equippedGear.reduce((sum, g) => sum + g.speedBonus, 0),
      jump: player.jump + player.equippedGear.reduce((sum, g) => sum + g.jumpBonus, 0),
      technique: player.technique + player.equippedGear.reduce((sum, g) => sum + g.techniqueBonus, 0),
      stamina: player.stamina + player.equippedGear.reduce((sum, g) => sum + g.staminaBonus, 0),
    };

    const queuedPlayer: QueuedPlayer = {
      userId,
      playerId,
      twitchUsername,
      displayName,
      joinedAt: new Date(),
      stats,
    };

    queue.players.push(queuedPlayer);
    this.playersInQueue.add(playerId);

    this.emit('queue:join', { matchType, player: queuedPlayer, queueSize: queue.players.length });

    // Check if queue is full
    if (queue.players.length >= queue.maxPlayers) {
      return this.startMatch(matchType);
    }

    return {
      success: true,
      message: `Joined ${matchType} queue (${queue.players.length}/${queue.maxPlayers} players)`,
    };
  }

  /**
   * Leave a queue
   */
  leaveQueue(playerId: string): { success: boolean; message: string } {
    if (!this.playersInQueue.has(playerId)) {
      return {
        success: false,
        message: 'You are not in any queue',
      };
    }

    // Find and remove player from all queues
    for (const [matchType, queue] of this.queues.entries()) {
      const index = queue.players.findIndex(p => p.playerId === playerId);
      if (index !== -1) {
        queue.players.splice(index, 1);
        this.playersInQueue.delete(playerId);
        this.emit('queue:leave', { matchType, playerId, queueSize: queue.players.length });
        return {
          success: true,
          message: `Left ${matchType} queue`,
        };
      }
    }

    return {
      success: false,
      message: 'Player not found in any queue',
    };
  }

  /**
   * Start a match when queue is full
   */
  private async startMatch(matchType: MatchType): Promise<{ success: boolean; message: string; matchResult: MatchResult }> {
    const queue = this.queues.get(matchType);
    if (!queue || queue.players.length < queue.maxPlayers) {
      return {
        success: false,
        message: 'Queue is not full',
        matchResult: {} as MatchResult,
      };
    }

    // Split players into two teams (balanced by total stats)
    const players = [...queue.players];
    const teams = this.balanceTeams(players);

    // Create match in database
    const match = await this.prisma.match.create({
      data: {
        playerId: teams.teamA[0].playerId, // Primary player for match record
        opponentId: null, // Team match
        matchType: matchType.toUpperCase() as any,
        playerScore: 0,
        opponentScore: 0,
        won: false,
      },
    });

    // Clear the queue
    queue.players.forEach(p => this.playersInQueue.delete(p.playerId));
    queue.players = [];
    queue.createdAt = new Date();

    const matchResult: MatchResult = {
      matchId: match.id,
      teamA: teams.teamA,
      teamB: teams.teamB,
      matchType,
    };

    this.emit('match:start', matchResult);

    return {
      success: true,
      message: `Match starting! Team A: ${teams.teamA.map(p => p.displayName).join(', ')} vs Team B: ${teams.teamB.map(p => p.displayName).join(', ')}`,
      matchResult,
    };
  }

  /**
   * Balance teams by total stats
   */
  private balanceTeams(players: QueuedPlayer[]): { teamA: QueuedPlayer[]; teamB: QueuedPlayer[] } {
    // Sort players by total stats (descending)
    const sorted = [...players].sort((a, b) => {
      const totalA = a.stats.power + a.stats.speed + a.stats.jump + a.stats.technique + a.stats.stamina;
      const totalB = b.stats.power + b.stats.speed + b.stats.jump + b.stats.technique + b.stats.stamina;
      return totalB - totalA;
    });

    const teamA: QueuedPlayer[] = [];
    const teamB: QueuedPlayer[] = [];
    let teamATotal = 0;
    let teamBTotal = 0;

    // Distribute players to balance teams
    for (const player of sorted) {
      const playerTotal = player.stats.power + player.stats.speed + player.stats.jump + 
                         player.stats.technique + player.stats.stamina;

      if (teamA.length < teamB.length || (teamATotal <= teamBTotal && teamA.length === teamB.length)) {
        teamA.push(player);
        teamATotal += playerTotal;
      } else {
        teamB.push(player);
        teamBTotal += playerTotal;
      }
    }

    return { teamA, teamB };
  }

  /**
   * Get queue status
   */
  getQueueStatus(matchType?: MatchType): Record<MatchType, { players: number; maxPlayers: number; playerList: string[] }> | { players: number; maxPlayers: number; playerList: string[] } {
    if (matchType) {
      const queue = this.queues.get(matchType);
      if (!queue) {
        throw new Error(`Invalid match type: ${matchType}`);
      }
      return {
        players: queue.players.length,
        maxPlayers: queue.maxPlayers,
        playerList: queue.players.map(p => p.displayName),
      };
    }

    const status: Record<string, any> = {};
    for (const [type, queue] of this.queues.entries()) {
      status[type] = {
        players: queue.players.length,
        maxPlayers: queue.maxPlayers,
        playerList: queue.players.map(p => p.displayName),
      };
    }
    return status as Record<MatchType, { players: number; maxPlayers: number; playerList: string[] }>;
  }

  /**
   * Check if player is in queue
   */
  isPlayerInQueue(playerId: string): { inQueue: boolean; matchType?: MatchType } {
    if (!this.playersInQueue.has(playerId)) {
      return { inQueue: false };
    }

    for (const [matchType, queue] of this.queues.entries()) {
      if (queue.players.some(p => p.playerId === playerId)) {
        return { inQueue: true, matchType };
      }
    }

    return { inQueue: false };
  }

  /**
   * Clear all queues (admin function)
   */
  clearAllQueues(): void {
    for (const queue of this.queues.values()) {
      queue.players.forEach(p => this.playersInQueue.delete(p.playerId));
      queue.players = [];
      queue.createdAt = new Date();
    }
    this.emit('queues:cleared');
  }
}

