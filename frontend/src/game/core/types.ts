/**
 * Shared types for the game engine
 */

export interface Vector2 {
  x: number;
  y: number;
}

export interface Sprite {
  id: string;
  position: Vector2;
  size: Vector2;
  rotation: number;
  spriteSheet: string; // Path to sprite sheet
  frame: number; // Current frame in sprite sheet
  scale: number;
  visible: boolean;
}

export interface PlayerSprite extends Sprite {
  playerId: string;
  stats: {
    power: number;
    speed: number;
    jump: number;
    technique: number;
    stamina: number;
  };
  animationState: 'idle' | 'serving' | 'spiking' | 'blocking' | 'digging' | 'setting' | 'running' | 'jumping';
  velocity: Vector2;
  isJumping: boolean;
  jumpHeight: number;
  positionOnCourt: 'front-left' | 'front-center' | 'front-right' | 'back-left' | 'back-center' | 'back-right';
  role: 'spiker' | 'setter' | 'blocker' | 'libero' | 'all-rounder';
  targetPosition?: Vector2; // Where player is moving to
}

export interface BallSprite extends Sprite {
  velocity: Vector2;
  inPlay: boolean;
  lastTouchedBy: 'player' | 'opponent' | null;
}

export interface Court {
  width: number; // Horizontal length of court (side-scrolling view)
  height: number; // Vertical height (ground to ceiling)
  netHeight: number; // Height of the net
  netPosition: number; // X position of net (middle of court horizontally)
  groundY: number; // Y position of the ground (players stand here)
  frontZone: number; // Distance from net to attack line (3m)
  backZone: number; // Distance from attack line to back line
}

export interface Camera {
  x: number; // Camera X position (follows ball)
  y: number; // Camera Y position
  targetX: number; // Target X to smoothly follow
  targetY: number; // Target Y to smoothly follow
  zoom: number; // Camera zoom level
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  };
}

