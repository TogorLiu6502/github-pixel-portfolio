import Phaser from 'phaser';
import { PLAYER_CONFIG } from '../config/constants';

export class Player extends Phaser.Physics.Arcade.Sprite {
  private readonly bodyRef: Phaser.Physics.Arcade.Body;
  private inputEnabled = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private wasGrounded = false;
  private idleClock = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'player');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.bodyRef = this.body as Phaser.Physics.Arcade.Body;
    this.bodyRef.setSize(12, 19).setOffset(6, 4);
    this.bodyRef.setCollideWorldBounds(true);
    this.bodyRef.setMaxVelocity(PLAYER_CONFIG.maxSpeed, PLAYER_CONFIG.maxFallSpeed);
    this.setDepth(40);
    this.setOrigin(0.5, 0.5);
  }

  setInputEnabled(enabled: boolean): void {
    this.inputEnabled = enabled;
    if (!enabled) {
      this.bodyRef.setVelocityX(0);
    }
  }

  get isGrounded(): boolean {
    return this.bodyRef.blocked.down || this.bodyRef.touching.down;
  }

  get verticalSpeed(): number {
    return this.bodyRef.velocity.y;
  }

  get horizontalSpeed(): number {
    return this.bodyRef.velocity.x;
  }

  updateMovement(targetWorldX: number, deltaMs: number): void {
    const dt = deltaMs / 1000;
    const grounded = this.isGrounded;
    if (grounded) {
      this.coyoteTimer = PLAYER_CONFIG.coyoteTime;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - deltaMs);
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - deltaMs);
    }

    if (this.inputEnabled) {
      const distance = targetWorldX - this.x;
      const absoluteDistance = Math.abs(distance);
      const direction = Math.sign(distance);
      if (absoluteDistance <= PLAYER_CONFIG.deadZone) {
        this.bodyRef.setVelocityX(Phaser.Math.Linear(this.bodyRef.velocity.x, 0, PLAYER_CONFIG.deceleration * dt));
      } else {
        const desiredSpeed = Phaser.Math.Clamp(
          absoluteDistance * PLAYER_CONFIG.distanceSpeedScale,
          PLAYER_CONFIG.minSpeed,
          PLAYER_CONFIG.maxSpeed,
        ) * direction;
        this.bodyRef.setVelocityX(
          moveTowards(
            this.bodyRef.velocity.x,
            desiredSpeed,
            PLAYER_CONFIG.acceleration * dt,
          ),
        );
      }

      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.performJump();
      }
    }

    if (!grounded && this.wasGrounded) {
      this.setFrameState('fall');
    } else if (grounded && !this.wasGrounded) {
      this.setFrameState('land');
    } else if (!grounded) {
      this.setFrameState(this.bodyRef.velocity.y < 0 ? 'jump' : 'fall');
    } else if (Math.abs(this.bodyRef.velocity.x) > 4) {
      this.setFrameState('run');
    } else {
      this.setFrameState('idle');
    }

    this.wasGrounded = grounded;
    this.idleClock += deltaMs;
    const bob = grounded && Math.abs(this.bodyRef.velocity.x) < 4 ? Math.sin(this.idleClock * 0.006) * 0.35 : 0;
    this.setScale(1 + bob * 0.012, 1 - bob * 0.012);
    this.setFlipX(this.bodyRef.velocity.x < -1);
  }

  requestJump(): void {
    this.jumpBufferTimer = PLAYER_CONFIG.jumpBuffer;
    if (this.inputEnabled && this.coyoteTimer > 0) {
      this.performJump();
    }
  }

  bounce(horizontal: number, vertical = PLAYER_CONFIG.bounceVelocity): void {
    this.bodyRef.setVelocity(horizontal, vertical);
    this.setFrameState('jump');
  }

  setGravityEnabled(enabled: boolean): void {
    this.bodyRef.allowGravity = enabled;
  }

  private performJump(): void {
    this.bodyRef.setVelocityY(-PLAYER_CONFIG.jumpVelocity);
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.setFrameState('jump');
  }

  private setFrameState(state: 'idle' | 'run' | 'jump' | 'fall' | 'land'): void {
    this.setData('state', state);
    const tint = state === 'jump' || state === 'fall' ? 0xb88be8 : 0x9d78c9;
    this.setTint(tint);
  }
}

function moveTowards(current: number, target: number, maxDelta: number): number {
  if (Math.abs(target - current) <= maxDelta) return target;
  return current + Math.sign(target - current) * maxDelta;
}
