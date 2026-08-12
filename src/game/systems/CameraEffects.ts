import Phaser from 'phaser';

export class CameraEffects {
  constructor(private readonly scene: Phaser.Scene) {}

  shake(duration: number, intensity: number): void {
    this.scene.cameras.main.shake(duration, intensity, false);
  }

  flash(duration: number, color = 0xffe7a0): void {
    this.scene.cameras.main.flash(duration, (color >> 16) & 0xff, (color >> 8) & 0xff, color & 0xff);
  }

  setDistortion(strength: number): void {
    document.documentElement.style.setProperty('--crt-distortion', String(Math.max(0, strength)));
  }

  reset(): void {
    this.setDistortion(0);
    const overlay = document.querySelector<HTMLElement>('#transition-overlay');
    overlay?.classList.remove('is-visible');
  }
}
