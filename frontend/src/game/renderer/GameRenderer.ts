/**
 * Game Renderer - Canvas-based rendering for volleyball matches
 * Designed to work with sprite sheets
 */

import { Vector2, Sprite, PlayerSprite, BallSprite, Court, Camera } from '../core/types';

import { Vector2, Sprite, PlayerSprite, BallSprite, Court, Camera } from '../core/types';

export interface RenderConfig {
  canvas: HTMLCanvasElement;
  court: Court;
  camera?: Camera;
  backgroundColor?: string;
  showDebug?: boolean;
}

export class GameRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private court: Court;
  private camera: Camera;
  private backgroundColor: string;
  private showDebug: boolean;
  private sprites: Map<string, Sprite> = new Map();
  private spriteSheets: Map<string, HTMLImageElement> = new Map();

  constructor(config: RenderConfig) {
    this.canvas = config.canvas;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not get 2D context from canvas');
    }
    this.ctx = ctx;
    this.court = config.court;
    this.camera = config.camera || this.createDefaultCamera();
    this.backgroundColor = config.backgroundColor || '#2d5016';
    this.showDebug = config.showDebug || false;

    // Set canvas size
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  /**
   * Create default camera
   */
  private createDefaultCamera(): Camera {
    return {
      x: this.court.netPosition,
      y: this.court.groundY - 200,
      targetX: this.court.netPosition,
      targetY: this.court.groundY - 200,
      zoom: 1,
      bounds: {
        minX: 0,
        maxX: this.court.width,
        minY: 0,
        maxY: this.court.height,
      },
    };
  }

  /**
   * Update camera to follow target (disabled for idle game)
   */
  updateCamera(targetX: number, targetY: number): void {
    // Camera stays fixed for idle game - no following needed
    // This method is kept for API compatibility but does nothing
  }

  /**
   * Set camera directly
   */
  setCamera(camera: Camera): void {
    this.camera = camera;
  }

  /**
   * Get camera
   */
  getCamera(): Camera {
    return { ...this.camera };
  }

  /**
   * Resize canvas to match container
   */
  resize(): void {
    const container = this.canvas.parentElement;
    if (container) {
      this.canvas.width = container.clientWidth;
      this.canvas.height = container.clientHeight;
    }
  }

  /**
   * Load a sprite sheet
   */
  async loadSpriteSheet(name: string, path: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.spriteSheets.set(name, img);
        resolve();
      };
      img.onerror = reject;
      img.src = path;
    });
  }

  /**
   * Register a sprite to be rendered
   */
  addSprite(sprite: Sprite): void {
    this.sprites.set(sprite.id, sprite);
  }

  /**
   * Remove a sprite
   */
  removeSprite(id: string): void {
    this.sprites.delete(id);
  }

  /**
   * Update sprite
   */
  updateSprite(sprite: Sprite): void {
    this.sprites.set(sprite.id, sprite);
  }

  /**
   * Clear all sprites
   */
  clearSprites(): void {
    this.sprites.clear();
  }

  /**
   * Render a single frame (with camera transform)
   */
  render(): void {
    // Clear canvas
    this.ctx.fillStyle = this.backgroundColor;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Apply camera transform
    this.ctx.save();
    this.ctx.scale(this.camera.zoom, this.camera.zoom);
    this.ctx.translate(-this.camera.x + this.canvas.width / 2 / this.camera.zoom, -this.camera.y + this.canvas.height / 2 / this.camera.zoom);

    // Draw court
    this.drawCourt();

    // Draw sprites
    this.sprites.forEach(sprite => {
      if (sprite.visible) {
        this.drawSprite(sprite);
      }
    });

    this.ctx.restore();

    // Draw debug info (not affected by camera)
    if (this.showDebug) {
      this.drawDebug();
    }
  }

  /**
   * Draw the volleyball court (side-scrolling 2D view)
   */
  private drawCourt(): void {
    const { width, height, netPosition, netHeight, groundY } = this.court;
    const scaleX = this.canvas.width / width;
    const scaleY = this.canvas.height / height;

    // Draw sky/background gradient
    const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
    gradient.addColorStop(0, '#87CEEB'); // Sky blue
    gradient.addColorStop(1, '#E0F6FF'); // Light blue
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw ground
    const groundYPos = groundY * scaleY;
    this.ctx.fillStyle = '#2d5016'; // Court green
    this.ctx.fillRect(0, groundYPos, this.canvas.width, this.canvas.height - groundYPos);

    // Draw court boundary lines
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 3;
    
    // Left boundary
    this.ctx.beginPath();
    this.ctx.moveTo(0, groundYPos);
    this.ctx.lineTo(0, this.canvas.height);
    this.ctx.stroke();
    
    // Right boundary
    this.ctx.beginPath();
    this.ctx.moveTo(this.canvas.width, groundYPos);
    this.ctx.lineTo(this.canvas.width, this.canvas.height);
    this.ctx.stroke();

    // Draw center line (net position)
    const netX = netPosition * scaleX;
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([5, 5]);
    this.ctx.beginPath();
    this.ctx.moveTo(netX, groundYPos);
    this.ctx.lineTo(netX, this.canvas.height);
    this.ctx.stroke();
    this.ctx.setLineDash([]);

    // Draw net (vertical in middle)
    this.ctx.strokeStyle = '#888888';
    this.ctx.lineWidth = 4;
    const netTopY = groundYPos - (netHeight * scaleY);
    this.ctx.beginPath();
    this.ctx.moveTo(netX, netTopY);
    this.ctx.lineTo(netX, groundYPos);
    this.ctx.stroke();

    // Draw net posts
    this.ctx.fillStyle = '#654321'; // Brown
    const postWidth = 8;
    this.ctx.fillRect(netX - postWidth / 2, netTopY - 20, postWidth, 20);
    this.ctx.fillRect(netX - postWidth / 2, groundYPos, postWidth, 30);

    // Draw attack lines (3 meters from net)
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([10, 5]);
    const attackLineDistance = 300 * scaleX; // 3 meters = 300cm
    this.ctx.beginPath();
    this.ctx.moveTo(netX - attackLineDistance, groundYPos);
    this.ctx.lineTo(netX - attackLineDistance, this.canvas.height);
    this.ctx.moveTo(netX + attackLineDistance, groundYPos);
    this.ctx.lineTo(netX + attackLineDistance, this.canvas.height);
    this.ctx.stroke();
    this.ctx.setLineDash([]);
  }

  /**
   * Draw a sprite
   */
  private drawSprite(sprite: Sprite): void {
    const spriteSheet = this.spriteSheets.get(sprite.spriteSheet);
    
    if (spriteSheet) {
      // Draw from sprite sheet (placeholder - will implement frame extraction later)
      this.ctx.save();
      this.ctx.translate(sprite.position.x, sprite.position.y);
      this.ctx.rotate(sprite.rotation);
      this.ctx.scale(sprite.scale, sprite.scale);
      this.ctx.drawImage(
        spriteSheet,
        -sprite.size.x / 2,
        -sprite.size.y / 2,
        sprite.size.x,
        sprite.size.y
      );
      this.ctx.restore();
    } else {
      // Fallback: draw colored shapes for side-scrolling view
      this.ctx.save();
      this.ctx.translate(sprite.position.x, sprite.position.y);
      this.ctx.rotate(sprite.rotation);

      if (sprite.id.includes('ball')) {
        // Draw ball as circle
        this.ctx.fillStyle = '#ffffff';
        this.ctx.beginPath();
        this.ctx.arc(0, 0, sprite.size.x / 2, 0, Math.PI * 2);
        this.ctx.fill();
        // Add some detail
        this.ctx.strokeStyle = '#cccccc';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
      } else if (sprite.id.includes('player') || sprite.id.includes('opponent')) {
        // Draw player (Haikyuu-style placeholder)
        const playerSprite = sprite as PlayerSprite;
        const isPlayer = sprite.id.includes('player');
        const baseY = -sprite.size.y / 2;
        const jumpOffset = playerSprite.isJumping ? -playerSprite.jumpHeight : 0;
        
        // Body (jersey)
        this.ctx.fillStyle = isPlayer ? '#4a90e2' : '#e24a4a';
        this.ctx.fillRect(
          -sprite.size.x / 2,
          baseY + jumpOffset,
          sprite.size.x,
          sprite.size.y * 0.6
        );
        
        // Legs
        this.ctx.fillStyle = '#2a2a2a'; // Dark for shorts/pants
        this.ctx.fillRect(
          -sprite.size.x / 2,
          baseY + sprite.size.y * 0.6 + jumpOffset,
          sprite.size.x,
          sprite.size.y * 0.4
        );
        
        // Head
        this.ctx.fillStyle = '#ffdbac';
        this.ctx.beginPath();
        this.ctx.arc(0, baseY - 15 + jumpOffset, 15, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Arms (based on animation state)
        this.ctx.fillStyle = '#ffdbac';
        if (playerSprite.animationState === 'spiking' || playerSprite.animationState === 'serving') {
          // Arm raised
          this.ctx.fillRect(-sprite.size.x / 2 - 8, baseY - 20 + jumpOffset, 8, 40);
          this.ctx.fillRect(sprite.size.x / 2, baseY + jumpOffset, 8, 30);
        } else if (playerSprite.animationState === 'blocking') {
          // Both arms up
          this.ctx.fillRect(-sprite.size.x / 2 - 8, baseY - 30 + jumpOffset, 8, 50);
          this.ctx.fillRect(sprite.size.x / 2, baseY - 30 + jumpOffset, 8, 50);
        } else {
          // Normal arms
          this.ctx.fillRect(-sprite.size.x / 2 - 8, baseY + 10 + jumpOffset, 8, 30);
          this.ctx.fillRect(sprite.size.x / 2, baseY + 10 + jumpOffset, 8, 30);
        }
      } else {
        // Generic sprite
        this.ctx.fillStyle = '#888888';
        this.ctx.fillRect(
          -sprite.size.x / 2,
          -sprite.size.y / 2,
          sprite.size.x,
          sprite.size.y
        );
      }
      
      this.ctx.restore();
    }
  }

  /**
   * Draw debug information
   */
  private drawDebug(): void {
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = '12px monospace';
    this.ctx.fillText(`Sprites: ${this.sprites.size}`, 10, 20);
    this.ctx.fillText(`Canvas: ${this.canvas.width}x${this.canvas.height}`, 10, 35);
  }

  /**
   * Get canvas context (for advanced rendering)
   */
  getContext(): CanvasRenderingContext2D {
    return this.ctx;
  }

  /**
   * Get canvas element
   */
  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }
}

