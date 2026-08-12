import Phaser from 'phaser';
import { LIGHT_CONFIG } from '../config/constants';
import { Player } from '../entities/Player';

interface CandleLight {
  x: number;
  y: number;
  glow: Phaser.GameObjects.Arc;
  flame: Phaser.GameObjects.Sprite;
  ignited: boolean;
  phase: number;
}

export class LightingSystem {
  private readonly playerGlow: Phaser.GameObjects.Arc;
  private readonly playerCore: Phaser.GameObjects.Arc;
  private readonly candles: CandleLight[] = [];
  private player: Player | null = null;
  private elapsed = 0;
  private caveActive = false;

  constructor(private readonly scene: Phaser.Scene) {
    this.playerGlow = scene.add.circle(0, 0, LIGHT_CONFIG.playerRadius, 0x74e3d2, 0.08)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(10)
      .setVisible(false);
    this.playerCore = scene.add.circle(0, 0, 12, 0xb8fff0, 0.13)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(11)
      .setVisible(false);
  }

  attachPlayer(player: Player): void {
    this.player = player;
  }

  setCaveActive(active: boolean): void {
    this.caveActive = active;
    this.playerGlow.setVisible(active);
    this.playerCore.setVisible(active);
  }

  addCandle(x: number, y: number): void {
    const glow = this.scene.add.circle(x, y, 13, 0xf5ba5f, 0.0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(11);
    const flame = this.scene.add.sprite(x, y - 6, 'candle-flame').setDepth(24).setVisible(false);
    this.candles.push({ x, y, glow, flame, ignited: false, phase: Phaser.Math.FloatBetween(0, Math.PI * 2) });
  }

  igniteNear(playerX: number, playerY: number): boolean {
    let ignitedAny = false;
    for (const candle of this.candles) {
      if (!candle.ignited && Phaser.Math.Distance.Between(playerX, playerY, candle.x, candle.y) < 30) {
        candle.ignited = true;
        candle.flame.setVisible(true);
        ignitedAny = true;
      }
    }
    return ignitedAny;
  }

  update(deltaMs: number): void {
    this.elapsed += deltaMs;
    if (this.player && this.caveActive) {
      this.playerGlow.setPosition(this.player.x, this.player.y);
      this.playerCore.setPosition(this.player.x, this.player.y - 1);
      this.playerGlow.setAlpha(0.055 + (Math.sin(this.elapsed * 0.004) + 1) * 0.018);
      this.playerCore.setAlpha(0.1 + (Math.sin(this.elapsed * 0.006) + 1) * 0.025);
    }
    for (const candle of this.candles) {
      if (!candle.ignited) continue;
      const flicker = (Math.sin(this.elapsed * 0.013 + candle.phase) + 1) * 0.5;
      candle.glow.setAlpha(0.06 + flicker * 0.035);
      candle.flame.setScale(0.9 + flicker * 0.18, 0.9 + (1 - flicker) * 0.16);
      candle.flame.setPosition(candle.x, candle.y - 6 - flicker * 0.8);
    }
  }

  destroy(): void {
    this.playerGlow.destroy();
    this.playerCore.destroy();
    for (const candle of this.candles) {
      candle.glow.destroy();
      candle.flame.destroy();
    }
    this.candles.length = 0;
  }
}
