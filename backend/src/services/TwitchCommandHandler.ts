/**
 * Twitch Command Handler
 * Handles chat commands for matchmaking queues
 */

import tmi from 'tmi.js';
import { QueueService, MatchType } from './QueueService';
import { PrismaClient } from '@prisma/client';
import { Server } from 'socket.io';

export interface TwitchConfig {
  username: string;
  oauthToken: string;
  channels: string[]; // Channel names to join
}

export class TwitchCommandHandler {
  private client: tmi.Client | null = null;
  private queueService: QueueService;
  private prisma: PrismaClient;
  private io: Server;
  private config: TwitchConfig | null = null;

  constructor(queueService: QueueService, prisma: PrismaClient, io: Server) {
    this.queueService = queueService;
    this.prisma = prisma;
    this.io = io;

    // Set up queue event listeners
    this.setupQueueListeners();
  }

  /**
   * Connect to Twitch chat
   */
  async connect(config: TwitchConfig): Promise<void> {
    this.config = config;

    this.client = new tmi.Client({
      options: { debug: false },
      connection: {
        secure: true,
        reconnect: true,
      },
      identity: {
        username: config.username,
        password: config.oauthToken, // OAuth token, not password
      },
      channels: config.channels,
    });

    this.client.on('message', this.handleMessage.bind(this));
    this.client.on('connected', () => {
      console.log(`✅ Connected to Twitch chat as ${config.username}`);
    });

    await this.client.connect();
  }

  /**
   * Disconnect from Twitch chat
   */
  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.disconnect();
      this.client = null;
    }
  }

  /**
   * Handle chat messages
   */
  private async handleMessage(
    channel: string,
    tags: tmi.ChatUserstate,
    message: string,
    self: boolean
  ): Promise<void> {
    // Ignore bot's own messages
    if (self) return;

    const username = tags.username || '';
    const displayName = tags['display-name'] || username;
    const command = message.trim().toLowerCase();

    // Parse commands
    if (command.startsWith('!queue') || command.startsWith('!q')) {
      await this.handleQueueCommand(channel, username, displayName, command);
    } else if (command.startsWith('!leave') || command.startsWith('!unqueue')) {
      await this.handleLeaveCommand(channel, username, displayName);
    } else if (command.startsWith('!queuestatus') || command.startsWith('!qs')) {
      await this.handleStatusCommand(channel);
    }
  }

  /**
   * Handle queue command: !queue 1v1, !queue 2v2, etc.
   */
  private async handleQueueCommand(
    channel: string,
    username: string,
    displayName: string,
    command: string
  ): Promise<void> {
    const parts = command.split(' ');
    let matchType: MatchType = '1v1';

    if (parts.length > 1) {
      const typeArg = parts[1].toLowerCase();
      if (['1v1', '2v2', '3v3', '4v4', '5v5'].includes(typeArg)) {
        matchType = typeArg as MatchType;
      }
    }

    // Find user in database
    const user = await this.prisma.user.findUnique({
      where: { twitchUsername: username.toLowerCase() },
      include: {
        players: {
          take: 1,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!user) {
      this.sendMessage(channel, `@${displayName} You need to register first! Visit the web app to create your account.`);
      return;
    }

    if (user.players.length === 0) {
      this.sendMessage(channel, `@${displayName} You need to create a player first! Visit the web app.`);
      return;
    }

    const player = user.players[0];

    // Check if already in queue
    const inQueue = this.queueService.isPlayerInQueue(player.id);
    if (inQueue.inQueue) {
      this.sendMessage(channel, `@${displayName} You are already in the ${inQueue.matchType} queue!`);
      return;
    }

    // Join queue
    const result = await this.queueService.joinQueue(
      matchType,
      user.id,
      player.id,
      user.twitchUsername,
      user.displayName
    );

    if (result.success) {
      if (result.matchResult) {
        // Match is starting!
        this.sendMessage(
          channel,
          `🎮 Match starting! ${result.matchResult.teamA.map(p => p.displayName).join(', ')} vs ${result.matchResult.teamB.map(p => p.displayName).join(', ')}`
        );
      } else {
        this.sendMessage(channel, `@${displayName} ${result.message}`);
      }
    } else {
      this.sendMessage(channel, `@${displayName} ${result.message}`);
    }
  }

  /**
   * Handle leave queue command
   */
  private async handleLeaveCommand(
    channel: string,
    username: string,
    displayName: string
  ): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { twitchUsername: username.toLowerCase() },
      include: { players: { take: 1 } },
    });

    if (!user || user.players.length === 0) {
      this.sendMessage(channel, `@${displayName} You are not in any queue.`);
      return;
    }

    const result = this.queueService.leaveQueue(user.players[0].id);
    this.sendMessage(channel, `@${displayName} ${result.message}`);
  }

  /**
   * Handle queue status command
   */
  private async handleStatusCommand(channel: string): Promise<void> {
    const status = this.queueService.getQueueStatus();
    const statusMessages: string[] = [];

    for (const [type, queue] of Object.entries(status)) {
      if (queue.players > 0) {
        statusMessages.push(`${type}: ${queue.players}/${queue.maxPlayers} (${queue.playerList.join(', ')})`);
      }
    }

    if (statusMessages.length === 0) {
      this.sendMessage(channel, 'No active queues. Use !queue 1v1 (or 2v2, 3v3, 4v4, 5v5) to join!');
    } else {
      this.sendMessage(channel, `Queue Status: ${statusMessages.join(' | ')}`);
    }
  }

  /**
   * Send message to Twitch chat
   */
  private sendMessage(channel: string, message: string): void {
    if (this.client) {
      this.client.say(channel, message).catch(err => {
        console.error('Error sending Twitch message:', err);
      });
    }
  }

  /**
   * Set up queue event listeners for Socket.io broadcasts
   */
  private setupQueueListeners(): void {
    this.queueService.on('queue:join', (data) => {
      this.io.emit('queue:update', {
        matchType: data.matchType,
        queueSize: data.queueSize,
        player: data.player.displayName,
      });
    });

    this.queueService.on('queue:leave', (data) => {
      this.io.emit('queue:update', {
        matchType: data.matchType,
        queueSize: data.queueSize,
        playerLeft: data.playerId,
      });
    });

    this.queueService.on('match:start', (matchResult) => {
      this.io.emit('match:started', matchResult);
    });
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.client !== null;
  }
}

