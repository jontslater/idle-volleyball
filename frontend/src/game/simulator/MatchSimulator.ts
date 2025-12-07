/**
 * Match Simulator - Coordinates game engine and renderer
 * Handles the full match simulation with visual representation
 */

import { GameEngine, MatchConfig, MatchState } from '../core/GameEngine';
import { GameRenderer, RenderConfig } from '../renderer/GameRenderer';
import { PlayerSprite, BallSprite, Court, Vector2, Camera } from '../core/types';
import { RallySimulator, RallySequence } from '../core/RallySimulator';

export interface SimulatorConfig {
  canvas: HTMLCanvasElement;
  playerStats: {
    power: number;
    speed: number;
    jump: number;
    technique: number;
    stamina: number;
  };
  opponentStats: {
    power: number;
    speed: number;
    jump: number;
    technique: number;
    stamina: number;
  };
  onMatchComplete?: (result: { winner: 'player' | 'opponent'; finalScore: { player: number; opponent: number } }) => void;
}

export class MatchSimulator {
  private engine: GameEngine;
  private renderer: GameRenderer;
  private court: Court;
  private playerSprite: PlayerSprite | null = null;
  private opponentSprite: PlayerSprite | null = null;
  private ballSprite: BallSprite | null = null;
  private animationFrameId: number | null = null;

  constructor(config: SimulatorConfig) {
    // Initialize court dimensions for Haikyuu-style side-scrolling view
    // Court is 18m long (horizontal) x ~7m tall (vertical view)
    this.court = {
      width: 1800, // 18 meters horizontal (in cm)
      height: 700,  // ~7 meters vertical view height (in cm)
      netHeight: 243, // 2.43m net height (in cm)
      netPosition: 900, // Middle of court horizontally
      groundY: 600, // Ground position (players stand here)
      frontZone: 300, // 3 meters from net
      backZone: 600, // 6 meters from attack line to back
    };

    // Initialize camera (fixed position for idle game)
    const camera: Camera = {
      x: this.court.netPosition, // Fixed at net
      y: this.court.groundY - 200, // Fixed height
      targetX: this.court.netPosition,
      targetY: this.court.groundY - 200,
      zoom: 0.8, // Slightly zoomed to see full court
      bounds: {
        minX: 0,
        maxX: this.court.width,
        minY: 0,
        maxY: this.court.height,
      },
    };

    // Initialize renderer
    this.renderer = new GameRenderer({
      canvas: config.canvas,
      court: this.court,
      camera,
      backgroundColor: '#87CEEB', // Sky blue
      showDebug: true,
    });

    // Initialize game engine
    this.engine = new GameEngine();

    // Set up event listeners
    this.setupEventListeners(config.onMatchComplete);

    // Create sprites
    this.createSprites(config.playerStats, config.opponentStats);

    // Start rendering loop
    this.startRenderLoop();
  }

  /**
   * Start a match
   */
  startMatch(): void {
    if (!this.playerSprite || !this.opponentSprite) return;

    const matchConfig: MatchConfig = {
      playerStats: this.playerSprite.stats,
      opponentStats: this.opponentSprite.stats,
      maxSets: 3,
      pointsPerSet: 25,
    };

    this.engine.startMatch(matchConfig);
  }

  /**
   * Pause match
   */
  pause(): void {
    this.engine.pause();
  }

  /**
   * Resume match
   */
  resume(): void {
    this.engine.resume();
  }

  /**
   * Stop match
   */
  stop(): void {
    this.engine.stop();
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Get current match state
   */
  getMatchState(): MatchState | null {
    return this.engine.getMatchState();
  }

  /**
   * Get game engine (for event listening)
   */
  getEngine(): GameEngine {
    return this.engine;
  }

  /**
   * Create sprites for players and ball (Haikyuu-style)
   */
  private createSprites(
    playerStats: SimulatorConfig['playerStats'],
    opponentStats: SimulatorConfig['opponentStats']
  ): void {
    // Player sprite (left side of court)
    this.playerSprite = {
      id: 'player',
      position: { 
        x: this.court.netPosition - 200, // Back court position
        y: this.court.groundY - 60 // Standing on ground
      },
      size: { x: 60, y: 120 },
      rotation: 0,
      spriteSheet: '',
      frame: 0,
      scale: 1,
      visible: true,
      playerId: 'player',
      stats: playerStats,
      animationState: 'idle',
      velocity: { x: 0, y: 0 },
      isJumping: false,
      jumpHeight: 0,
      positionOnCourt: 'back-center',
      role: 'all-rounder',
    };

    // Opponent sprite (right side of court)
    this.opponentSprite = {
      id: 'opponent',
      position: { 
        x: this.court.netPosition + 200, // Back court position
        y: this.court.groundY - 60
      },
      size: { x: 60, y: 120 },
      rotation: 0,
      spriteSheet: '',
      frame: 0,
      scale: 1,
      visible: true,
      playerId: 'opponent',
      stats: opponentStats,
      animationState: 'idle',
      velocity: { x: 0, y: 0 },
      isJumping: false,
      jumpHeight: 0,
      positionOnCourt: 'back-center',
      role: 'all-rounder',
    };

    // Ball sprite
    this.ballSprite = {
      id: 'ball',
      position: { 
        x: this.court.netPosition, 
        y: this.court.groundY - 100
      },
      size: { x: 24, y: 24 },
      rotation: 0,
      spriteSheet: '',
      frame: 0,
      scale: 1,
      visible: false,
      velocity: { x: 0, y: 0 },
      inPlay: false,
      lastTouchedBy: null,
    };

    // Register sprites with renderer
    this.renderer.addSprite(this.playerSprite);
    this.renderer.addSprite(this.opponentSprite);
    this.renderer.addSprite(this.ballSprite);
  }

  /**
   * Set up event listeners
   */
  private setupEventListeners(
    onMatchComplete?: (result: { winner: 'player' | 'opponent'; finalScore: { player: number; opponent: number } }) => void
  ): void {
    this.engine.on('rally:complete', (rally) => {
      // Animate ball movement during rally
      this.animateRally(rally);
    });

    this.engine.on('match:complete', (result) => {
      if (onMatchComplete) {
        onMatchComplete(result);
      }
    });

    this.engine.on('score:update', (scores) => {
      // Update UI or trigger animations
      console.log('Score update:', scores);
    });
  }

  /**
   * Animate rally with Haikyuu-style detailed actions
   */
  private animateRally(rally: any): void {
    if (!this.ballSprite || !this.playerSprite || !this.opponentSprite) return;

    // Simulate detailed rally sequence
    const rallySequence = RallySimulator.simulateRally(
      this.playerSprite.stats,
      this.opponentSprite.stats,
      Math.random() > 0.5 ? 'player' : 'opponent'
    );

    this.ballSprite.inPlay = true;
    this.ballSprite.visible = true;

    let currentActionIndex = 0;
    let lastFrameTime = performance.now();

    const animateAction = () => {
      if (!this.ballSprite) return;

      const now = performance.now();
      const deltaTime = now - lastFrameTime;
      lastFrameTime = now;

      // Check if we should execute next action
      if (currentActionIndex < rallySequence.actions.length) {
        const action = rallySequence.actions[currentActionIndex];
        const elapsed = now - (rally.timestamp || now);
        
        if (elapsed >= action.timestamp) {
          this.executeAction(action);
          currentActionIndex++;
        }
      }

      // Update ball physics
      this.ballSprite.velocity.y += 0.5; // Gravity
      this.ballSprite.position.x += this.ballSprite.velocity.x * (deltaTime / 16);
      this.ballSprite.position.y += this.ballSprite.velocity.y * (deltaTime / 16);
      this.ballSprite.rotation += 0.1;

      // Update player jumping
      if (this.playerSprite.isJumping) {
        this.playerSprite.jumpHeight = Math.max(0, this.playerSprite.jumpHeight - 2);
        if (this.playerSprite.jumpHeight === 0) {
          this.playerSprite.isJumping = false;
        }
      }
      if (this.opponentSprite.isJumping) {
        this.opponentSprite.jumpHeight = Math.max(0, this.opponentSprite.jumpHeight - 2);
        if (this.opponentSprite.jumpHeight === 0) {
          this.opponentSprite.isJumping = false;
        }
      }

      // Camera stays fixed for idle game - no following

      // Update sprites in renderer
      this.renderer.updateSprite(this.playerSprite);
      this.renderer.updateSprite(this.opponentSprite);
      this.renderer.updateSprite(this.ballSprite);

      // Check if rally is complete
      if (currentActionIndex >= rallySequence.actions.length && 
          this.ballSprite.position.y > this.court.groundY) {
        this.ballSprite.inPlay = false;
        this.ballSprite.visible = false;
        this.ballSprite.velocity = { x: 0, y: 0 };
        return;
      }

      if (this.ballSprite.inPlay) {
        requestAnimationFrame(animateAction);
      }
    };

    // Start with first action
    if (rallySequence.actions.length > 0) {
      this.executeAction(rallySequence.actions[0]);
      currentActionIndex = 1;
    }

    animateAction();
  }

  /**
   * Execute a rally action
   */
  private executeAction(action: any): void {
    if (!this.ballSprite) return;

    // Set ball position
    this.ballSprite.position.x = action.position.x;
    this.ballSprite.position.y = action.position.y;

    if (action.target) {
      // Calculate velocity to reach target with arc
      const dx = action.target.x - action.position.x;
      const dy = action.target.y - action.position.y;
      const duration = 500; // ms
      const frames = duration / 16;
      
      // Horizontal velocity
      this.ballSprite.velocity.x = dx / frames;
      
      // Vertical velocity with arc (peak in middle)
      const peakHeight = Math.max(150, Math.abs(dy) + 100);
      this.ballSprite.velocity.y = -Math.sqrt(2 * peakHeight * 0.5); // Initial upward velocity
    }

    // Update player animations and positions
    if (action.player === 'player' && this.playerSprite) {
      this.playerSprite.animationState = action.type as any;
      // Move player towards ball
      this.playerSprite.targetPosition = { x: action.position.x - 100, y: this.court.groundY - 60 };
      
      if (action.type === 'spike' || action.type === 'block') {
        this.playerSprite.isJumping = true;
        this.playerSprite.jumpHeight = 150;
      } else {
        this.playerSprite.isJumping = false;
        this.playerSprite.jumpHeight = 0;
      }
    } else if (action.player === 'opponent' && this.opponentSprite) {
      this.opponentSprite.animationState = action.type as any;
      // Move opponent towards ball
      this.opponentSprite.targetPosition = { x: action.position.x + 100, y: this.court.groundY - 60 };
      
      if (action.type === 'spike' || action.type === 'block') {
        this.opponentSprite.isJumping = true;
        this.opponentSprite.jumpHeight = 150;
      } else {
        this.opponentSprite.isJumping = false;
        this.opponentSprite.jumpHeight = 0;
      }
    }
  }

  /**
   * Start render loop
   */
  private startRenderLoop(): void {
    const render = () => {
      this.renderer.render();
      this.animationFrameId = requestAnimationFrame(render);
    };
    render();
  }

  /**
   * Cleanup
   */
  destroy(): void {
    this.stop();
    this.renderer.clearSprites();
  }
}

