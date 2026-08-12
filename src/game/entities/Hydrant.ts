import Phaser from 'phaser';

export class Hydrant {
  readonly x: number;
  readonly baseY: number;
  private readonly scene: Phaser.Scene;
  private readonly root: Phaser.GameObjects.Container;
  private readonly art: Phaser.GameObjects.Graphics;
  private readonly bodyMarker: Phaser.GameObjects.Rectangle;
  private disposed = false;
  private shakeClock = 0;

  hitCount = 0;
  broken = false;

  constructor(scene: Phaser.Scene, x: number, baseY: number) {
    this.scene = scene;
    this.x = x;
    this.baseY = baseY;
    this.root = scene.add.container(x, baseY).setDepth(18);
    this.art = scene.add.graphics();
    this.root.add(this.art);
    this.bodyMarker = scene.add.rectangle(x, baseY - 10, 18, 20, 0x7e2c2f, 1).setDepth(17);
    this.draw();
  }

  get topY(): number {
    return this.baseY - 23;
  }

  get left(): number {
    return this.x - 10;
  }

  get right(): number {
    return this.x + 10;
  }

  isStomped(previousBottom: number, currentBottom: number, playerX: number, velocityY: number): boolean {
    return !this.broken
      && velocityY > 0
      && previousBottom <= this.topY + 3
      && currentBottom >= this.topY
      && playerX > this.left - 3
      && playerX < this.right + 3;
  }

  registerHit(): void {
    if (this.broken || this.hitCount >= 3) return;
    this.hitCount += 1;
    this.shakeClock = 130 + this.hitCount * 40;
    this.scene.tweens.add({
      targets: this.root,
      scaleY: 0.72,
      y: this.baseY + 4,
      duration: 70 + this.hitCount * 15,
      yoyo: true,
      ease: 'Quad.out',
    });
    this.draw();
  }

  update(deltaMs: number): void {
    if (this.disposed) return;
    if (this.shakeClock > 0) {
      this.shakeClock = Math.max(0, this.shakeClock - deltaMs);
      this.root.x = this.x + Math.sin(this.shakeClock * 0.22) * 0.55;
      this.bodyMarker.x = this.root.x;
    } else {
      this.root.x = this.x;
      this.bodyMarker.x = this.x;
    }
  }

  breakApart(): void {
    if (this.broken) return;
    this.broken = true;
    this.root.setVisible(false);
    this.bodyMarker.setVisible(false);
  }

  destroy(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.root.destroy(true);
    this.bodyMarker.destroy();
  }

  private draw(): void {
    this.art.clear();
    this.art.fillStyle(0x4a1c1d, 1);
    this.art.fillRect(-9, -16, 18, 16);
    this.art.fillStyle(0x8f332a, 1);
    this.art.fillRect(-7, -20, 14, 5);
    this.art.fillStyle(0xb34b35, 1);
    this.art.fillRect(-5, -19, 7, 3);
    this.art.fillStyle(0x4b1d20, 1);
    this.art.fillRect(-12, -13, 4, 5);
    this.art.fillRect(8, -13, 4, 5);
    this.art.fillStyle(0x2a1218, 1);
    this.art.fillRect(-11, -5, 22, 5);
    this.art.fillStyle(0xd08054, 0.5);
    this.art.fillRect(-5, -11, 2, 2);
    this.art.fillRect(4, -7, 2, 2);
  }
}
