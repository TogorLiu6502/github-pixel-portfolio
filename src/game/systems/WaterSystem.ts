import Phaser from 'phaser';
import { WATER_CONFIG } from '../config/constants';
import { ParticleSystem } from './ParticleSystem';

export class WaterSystem {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly particleSystem: ParticleSystem;
  private sourceX = 0;
  private elapsed = 0;
  private active = false;
  private burstClock = 0;

  constructor(scene: Phaser.Scene, particleSystem: ParticleSystem) {
    this.graphics = scene.add.graphics().setDepth(8);
    this.particleSystem = particleSystem;
  }

  start(sourceX: number): void {
    this.sourceX = sourceX;
    this.active = true;
    this.elapsed = 0;
    this.burstClock = 700;
    this.particleSystem.burst(sourceX, 145, 0x79d9dc, 22, 55, 110);
  }

  update(deltaMs: number): void {
    if (!this.active) return;
    this.elapsed += deltaMs;
    this.burstClock -= deltaMs;
    if (this.burstClock <= 0) {
      this.burstClock = 360;
      this.particleSystem.burst(this.sourceX, 145, 0x79d9dc, 7, 28, 105);
    }

    const progress = Math.min(1, this.elapsed / WATER_CONFIG.spreadDuration);
    const spread = Phaser.Math.Linear(12, WATER_CONFIG.maxSpread, progress);
    const wave = Math.sin(this.elapsed * 0.009) * 1.4;
    this.graphics.clear();
    this.graphics.fillStyle(0x195f72, 0.62);
    this.graphics.fillRect(this.sourceX - spread, 158 + wave, spread * 2, 5);
    this.graphics.fillStyle(0x66cbd0, 0.62);
    this.graphics.fillRect(this.sourceX - spread * 0.72, 157 + wave, spread * 1.44, 2);
    this.graphics.fillStyle(0xace4d7, 0.5);
    for (let index = 0; index < 8; index += 1) {
      const phase = this.elapsed * 0.004 + index * 1.8;
      const cellX = this.sourceX + Math.sin(phase) * spread * 0.82;
      this.graphics.fillRect(cellX, 155 + Math.sin(phase * 1.7) * 1.7, 3, 1);
    }
  }

  splash(x: number, y: number): void {
    this.particleSystem.burst(x, y, 0x90e5dc, 8, 32, 150);
  }

  destroy(): void {
    this.graphics.destroy();
  }
}
