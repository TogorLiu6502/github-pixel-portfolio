import Phaser from 'phaser';

export class FinalCard {
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  private readonly glow: Phaser.GameObjects.Arc;
  private readonly scene: Phaser.Scene;
  private clock = 0;
  active = true;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;
    this.glow = scene.add.circle(x, y, 13, 0xd3aa52, 0.12).setBlendMode(Phaser.BlendModes.ADD).setDepth(12);
    this.sprite = scene.physics.add.sprite(x, y, 'final-card');
    this.sprite.setDepth(16).setImmovable(true);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.allowGravity = false;
    body.setSize(16, 11);
  }

  update(deltaMs: number): void {
    if (!this.active) return;
    this.clock += deltaMs;
    const bob = Math.sin(this.clock * 0.004) * 2;
    this.sprite.y += (this.sprite.y - (this.glow.y + bob)) * -0.08;
    this.sprite.angle = Math.sin(this.clock * 0.0018) * 4;
    this.glow.setPosition(this.sprite.x, this.sprite.y + 1);
    this.glow.setAlpha(0.08 + (Math.sin(this.clock * 0.006) + 1) * 0.035);
  }

  flyToCamera(onComplete: () => void): void {
    if (!this.active) return;
    this.active = false;
    const camera = this.scene.cameras.main;
    this.scene.tweens.add({
      targets: [this.sprite, this.glow],
      x: camera.scrollX + camera.width * 0.72,
      y: camera.scrollY + camera.height * 0.48,
      scale: 4.8,
      angle: 18,
      duration: 680,
      ease: 'Back.inOut',
      onComplete,
    });
  }
}
