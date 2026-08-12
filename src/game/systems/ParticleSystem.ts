import Phaser from 'phaser';

interface PixelParticle {
  sprite: Phaser.GameObjects.Rectangle;
  velocityX: number;
  velocityY: number;
  gravity: number;
  bounce: number;
  life: number;
  maxLife: number;
  rotationSpeed: number;
}

export class ParticleSystem {
  private readonly particles: PixelParticle[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  burst(x: number, y: number, color: number, count: number, spread = 80, gravity = 220): void {
    for (let index = 0; index < count; index += 1) {
      const sprite = this.scene.add.rectangle(x, y, Phaser.Math.Between(1, 3), Phaser.Math.Between(1, 3), color, 1);
      sprite.setDepth(50);
      const life = Phaser.Math.Between(450, 1100);
      this.particles.push({
        sprite,
        velocityX: Phaser.Math.FloatBetween(-spread, spread),
        velocityY: Phaser.Math.FloatBetween(-spread * 1.45, -spread * 0.35),
        gravity,
        bounce: 0.28,
        life,
        maxLife: life,
        rotationSpeed: Phaser.Math.FloatBetween(-0.2, 0.2),
      });
    }
  }

  update(deltaMs: number, groundY = 166): void {
    const dt = deltaMs / 1000;
    for (let index = this.particles.length - 1; index >= 0; index -= 1) {
      const particle = this.particles[index];
      particle.life -= deltaMs;
      particle.velocityY += particle.gravity * dt;
      particle.sprite.x += particle.velocityX * dt;
      particle.sprite.y += particle.velocityY * dt;
      particle.sprite.rotation += particle.rotationSpeed;
      if (particle.sprite.y > groundY) {
        particle.sprite.y = groundY;
        particle.velocityY *= -particle.bounce;
        particle.velocityX *= 0.82;
      }
      particle.sprite.setAlpha(Math.max(0, particle.life / particle.maxLife));
      if (particle.life <= 0) {
        particle.sprite.destroy();
        this.particles.splice(index, 1);
      }
    }
  }

  clear(): void {
    for (const particle of this.particles) particle.sprite.destroy();
    this.particles.length = 0;
  }
}
