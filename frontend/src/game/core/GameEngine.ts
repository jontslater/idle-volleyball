/**
 * Core Game Engine for Idle Volleyball
 * Handles game loop, state management, and match simulation
 */

export interface GameState {
  isRunning: boolean;
  isPaused: boolean;
  currentTime: number;
  deltaTime: number;
}

export interface PlayerStats {
  power: number;
  speed: number;
  jump: number;
  technique: number;
  stamina: number;
}

export interface MatchState {
  playerScore: number;
  opponentScore: number;
  currentSet: number;
  maxSets: number;
  isComplete: boolean;
  winner: 'player' | 'opponent' | null;
  rallyHistory: Rally[];
}

export interface Rally {
  id: string;
  timestamp: number;
  playerWon: boolean;
  duration: number; // in milliseconds
}

export interface MatchConfig {
  playerStats: PlayerStats;
  opponentStats: PlayerStats;
  maxSets?: number;
  pointsPerSet?: number;
}

export class GameEngine {
  private state: GameState;
  private matchState: MatchState | null = null;
  private matchConfig: MatchConfig | null = null;
  private animationFrameId: number | null = null;
  private lastFrameTime: number = 0;
  private listeners: Map<string, Set<Function>> = new Map();

  constructor() {
    this.state = {
      isRunning: false,
      isPaused: false,
      currentTime: 0,
      deltaTime: 0,
    };
  }

  /**
   * Start a new match
   */
  startMatch(config: MatchConfig): void {
    this.matchConfig = {
      maxSets: 3,
      pointsPerSet: 25,
      ...config,
    };

    this.matchState = {
      playerScore: 0,
      opponentScore: 0,
      currentSet: 1,
      maxSets: this.matchConfig.maxSets || 3,
      isComplete: false,
      winner: null,
      rallyHistory: [],
    };

    this.state.isRunning = true;
    this.state.isPaused = false;
    this.lastFrameTime = performance.now();
    this.gameLoop();
    this.emit('match:start', this.matchState);
  }

  /**
   * Pause the game
   */
  pause(): void {
    this.state.isPaused = true;
    this.emit('game:pause');
  }

  /**
   * Resume the game
   */
  resume(): void {
    this.state.isPaused = false;
    this.lastFrameTime = performance.now();
    this.gameLoop();
    this.emit('game:resume');
  }

  /**
   * Stop the game
   */
  stop(): void {
    this.state.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.emit('game:stop');
  }

  /**
   * Main game loop
   */
  private gameLoop = (): void => {
    if (!this.state.isRunning) return;

    const currentTime = performance.now();
    this.state.deltaTime = currentTime - this.lastFrameTime;
    this.state.currentTime = currentTime;
    this.lastFrameTime = currentTime;

    if (!this.state.isPaused && this.matchState && !this.matchState.isComplete) {
      this.update(this.state.deltaTime);
    }

    this.emit('game:update', this.state);
    this.animationFrameId = requestAnimationFrame(this.gameLoop);
  };

  /**
   * Update game logic
   */
  private update(deltaTime: number): void {
    if (!this.matchState || !this.matchConfig) return;

    // Simulate rallies at intervals (e.g., every 2-5 seconds)
    const rallyInterval = 2000 + Math.random() * 3000;
    const timeSinceLastRally = this.matchState.rallyHistory.length > 0
      ? this.state.currentTime - this.matchState.rallyHistory[this.matchState.rallyHistory.length - 1].timestamp
      : Infinity;

    if (timeSinceLastRally >= rallyInterval) {
      this.simulateRally();
    }

    // Check for set completion
    this.checkSetCompletion();
  }

  /**
   * Simulate a single rally
   */
  private simulateRally(): void {
    if (!this.matchState || !this.matchConfig) return;

    const playerTotal = this.calculateTotalStat(this.matchConfig.playerStats);
    const opponentTotal = this.calculateTotalStat(this.matchConfig.opponentStats);

    // Add some randomness
    const playerRoll = playerTotal * (0.8 + Math.random() * 0.4);
    const opponentRoll = opponentTotal * (0.8 + Math.random() * 0.4);

    const playerWon = playerRoll > opponentRoll;
    const rallyDuration = 1000 + Math.random() * 2000; // 1-3 seconds

    const rally: Rally = {
      id: `rally_${Date.now()}_${Math.random()}`,
      timestamp: this.state.currentTime,
      playerWon,
      duration: rallyDuration,
    };

    this.matchState.rallyHistory.push(rally);

    if (playerWon) {
      this.matchState.playerScore++;
    } else {
      this.matchState.opponentScore++;
    }

    this.emit('rally:complete', rally);
    this.emit('score:update', {
      playerScore: this.matchState.playerScore,
      opponentScore: this.matchState.opponentScore,
    });
  }

  /**
   * Check if a set is complete
   */
  private checkSetCompletion(): void {
    if (!this.matchState || !this.matchConfig) return;

    const pointsPerSet = this.matchConfig.pointsPerSet || 25;
    const winByTwo = true; // Volleyball rules: must win by 2 points

    const playerWonSet = this.matchState.playerScore >= pointsPerSet &&
      (this.matchState.playerScore - this.matchState.opponentScore >= (winByTwo ? 2 : 1));
    const opponentWonSet = this.matchState.opponentScore >= pointsPerSet &&
      (this.matchState.opponentScore - this.matchState.playerScore >= (winByTwo ? 2 : 1));

    if (playerWonSet || opponentWonSet) {
      this.matchState.currentSet++;
      this.emit('set:complete', {
        setNumber: this.matchState.currentSet - 1,
        playerWon: playerWonSet,
      });

      // Check if match is complete
      const setsNeeded = Math.ceil(this.matchState.maxSets / 2);
      const playerSets = this.matchState.currentSet - 1;
      
      if (playerSets >= setsNeeded || (this.matchState.maxSets - playerSets) < setsNeeded) {
        this.matchState.isComplete = true;
        this.matchState.winner = playerWonSet ? 'player' : 'opponent';
        this.state.isRunning = false;
        this.emit('match:complete', {
          winner: this.matchState.winner,
          finalScore: {
            player: this.matchState.playerScore,
            opponent: this.matchState.opponentScore,
          },
        });
      } else {
        // Reset scores for next set
        this.matchState.playerScore = 0;
        this.matchState.opponentScore = 0;
        this.emit('set:start', { setNumber: this.matchState.currentSet });
      }
    }
  }

  /**
   * Calculate total stat value
   */
  private calculateTotalStat(stats: PlayerStats): number {
    return stats.power + stats.speed + stats.jump + stats.technique + stats.stamina;
  }

  /**
   * Get current match state
   */
  getMatchState(): MatchState | null {
    return this.matchState;
  }

  /**
   * Get game state
   */
  getState(): GameState {
    return { ...this.state };
  }

  /**
   * Event listener system
   */
  on(event: string, callback: Function): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  off(event: string, callback: Function): void {
    this.listeners.get(event)?.delete(callback);
  }

  private emit(event: string, data?: any): void {
    this.listeners.get(event)?.forEach(callback => callback(data));
  }
}

