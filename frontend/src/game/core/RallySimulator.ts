/**
 * Rally Simulator - Haikyuu-style rally simulation
 * Simulates detailed rally actions: serve, receive, set, spike, block, dig
 */

import { PlayerStats } from './GameEngine';

export interface RallyAction {
  type: 'serve' | 'receive' | 'set' | 'spike' | 'block' | 'dig' | 'point';
  player: 'player' | 'opponent';
  timestamp: number;
  success: boolean;
  position: { x: number; y: number };
  target?: { x: number; y: number };
}

export interface RallySequence {
  actions: RallyAction[];
  duration: number;
  winner: 'player' | 'opponent';
  pointType: 'spike' | 'block' | 'error' | 'ace';
}

export class RallySimulator {
  /**
   * Simulate a full rally with detailed actions
   */
  static simulateRally(
    playerStats: PlayerStats,
    opponentStats: PlayerStats,
    server: 'player' | 'opponent'
  ): RallySequence {
    const actions: RallyAction[] = [];
    let currentPlayer: 'player' | 'opponent' = server;
    let ballX = server === 'player' ? 300 : 1500; // Start position
    let ballY = 500; // Above ground
    let touches = 0;
    const maxTouches = 6; // Max 3 touches per side
    let rallyTime = 0;

    // Serve
    const serveSuccess = this.calculateActionSuccess(
      currentPlayer === 'player' ? playerStats : opponentStats,
      'serve'
    );
    
    actions.push({
      type: 'serve',
      player: currentPlayer,
      timestamp: rallyTime,
      success: serveSuccess,
      position: { x: ballX, y: ballY },
      target: { x: currentPlayer === 'player' ? 1200 : 600, y: 550 },
    });

    if (!serveSuccess) {
      // Service error
      return {
        actions,
        duration: rallyTime + 500,
        winner: currentPlayer === 'player' ? 'opponent' : 'player',
        pointType: 'ace',
      };
    }

    touches++;
    rallyTime += 800;
    currentPlayer = currentPlayer === 'player' ? 'opponent' : 'player';
    ballX = currentPlayer === 'player' ? 1200 : 600;

    // Rally continues
    while (touches < maxTouches && rallyTime < 10000) {
      const stats = currentPlayer === 'player' ? playerStats : opponentStats;
      const actionType = this.determineAction(touches, ballX);
      const success = this.calculateActionSuccess(stats, actionType);

      actions.push({
        type: actionType,
        player: currentPlayer,
        timestamp: rallyTime,
        success,
        position: { x: ballX, y: ballY },
        target: this.calculateTarget(currentPlayer, ballX, actionType),
      });

      if (!success) {
        // Action failed - point to other team
        return {
          actions,
          duration: rallyTime + 500,
          winner: currentPlayer === 'player' ? 'opponent' : 'player',
          pointType: actionType === 'spike' ? 'spike' : 'error',
        };
      }

      // Move ball
      const target = actions[actions.length - 1].target!;
      ballX = target.x;
      ballY = target.y;
      
      touches++;
      rallyTime += this.getActionDuration(actionType);
      
      // Switch sides if 3 touches
      if (touches % 3 === 0) {
        currentPlayer = currentPlayer === 'player' ? 'opponent' : 'player';
      }

      // Check if point scored (spike lands successfully)
      if (actionType === 'spike' && success) {
        const blockAttempt = touches < maxTouches && Math.random() > 0.3;
        if (!blockAttempt) {
          // Spike scores!
          return {
            actions,
            duration: rallyTime + 300,
            winner: currentPlayer,
            pointType: 'spike',
          };
        }
      }
    }

    // Rally timeout or max touches
    return {
      actions,
      duration: rallyTime,
      winner: Math.random() > 0.5 ? 'player' : 'opponent',
      pointType: 'error',
    };
  }

  /**
   * Determine what action a player should take
   */
  private static determineAction(touches: number, ballX: number): RallyAction['type'] {
    if (touches === 1) return 'receive';
    if (touches === 2) return 'set';
    if (touches === 3) return 'spike';
    if (touches === 4) return 'block';
    if (touches === 5) return 'dig';
    return 'spike';
  }

  /**
   * Calculate if an action succeeds based on stats
   */
  private static calculateActionSuccess(stats: PlayerStats, actionType: RallyAction['type']): boolean {
    let baseSuccess = 0.7;
    let statMultiplier = 0;

    switch (actionType) {
      case 'serve':
        statMultiplier = (stats.power + stats.technique) / 100;
        break;
      case 'receive':
        statMultiplier = (stats.technique + stats.speed) / 100;
        break;
      case 'set':
        statMultiplier = stats.technique / 50;
        break;
      case 'spike':
        statMultiplier = (stats.power + stats.jump) / 100;
        break;
      case 'block':
        statMultiplier = (stats.jump + stats.power) / 100;
        break;
      case 'dig':
        statMultiplier = (stats.speed + stats.technique) / 100;
        break;
    }

    const successRate = Math.min(0.95, baseSuccess + statMultiplier);
    return Math.random() < successRate;
  }

  /**
   * Calculate target position for an action
   */
  private static calculateTarget(
    player: 'player' | 'opponent',
    currentX: number,
    actionType: RallyAction['type']
  ): { x: number; y: number } {
    const netX = 900; // Middle of court
    const groundY = 600;

    switch (actionType) {
      case 'serve':
        return {
          x: player === 'player' ? 1200 + Math.random() * 300 : 300 + Math.random() * 300,
          y: groundY - 50 + Math.random() * 100,
        };
      case 'receive':
        return {
          x: player === 'player' ? 600 + Math.random() * 200 : 1200 + Math.random() * 200,
          y: groundY - 100,
        };
      case 'set':
        return {
          x: player === 'player' ? 800 + Math.random() * 200 : 1000 + Math.random() * 200,
          y: groundY - 200,
        };
      case 'spike':
        return {
          x: player === 'player' ? 1200 + Math.random() * 300 : 300 + Math.random() * 300,
          y: groundY - 20,
        };
      case 'block':
        return {
          x: netX + (player === 'player' ? 50 : -50),
          y: groundY - 250,
        };
      case 'dig':
        return {
          x: player === 'player' ? 700 + Math.random() * 200 : 1100 + Math.random() * 200,
          y: groundY - 150,
        };
      default:
        return { x: currentX, y: groundY };
    }
  }

  /**
   * Get duration of an action in milliseconds
   */
  private static getActionDuration(actionType: RallyAction['type']): number {
    switch (actionType) {
      case 'serve': return 600;
      case 'receive': return 400;
      case 'set': return 300;
      case 'spike': return 500;
      case 'block': return 400;
      case 'dig': return 350;
      default: return 400;
    }
  }
}

