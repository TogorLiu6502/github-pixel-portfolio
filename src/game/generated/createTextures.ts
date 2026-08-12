import Phaser from 'phaser';

type DrawTexture = (graphics: Phaser.GameObjects.Graphics) => void;

export function createGeneratedTextures(scene: Phaser.Scene): void {
  drawTexture(scene, 'player', 24, 24, (graphics) => {
    graphics.fillStyle(0x160f24, 1);
    graphics.fillRect(6, 4, 12, 16);
    graphics.fillStyle(0x392052, 1);
    graphics.fillRect(4, 1, 6, 9);
    graphics.fillRect(14, 1, 6, 9);
    graphics.fillStyle(0x6c3e8c, 1);
    graphics.fillRect(6, 0, 3, 5);
    graphics.fillRect(15, 0, 3, 5);
    graphics.fillStyle(0x75d7cd, 1);
    graphics.fillRect(8, 8, 2, 2);
    graphics.fillRect(14, 8, 2, 2);
    graphics.fillStyle(0x8a5ead, 1);
    graphics.fillRect(7, 20, 4, 3);
    graphics.fillRect(14, 20, 4, 3);
    graphics.fillStyle(0x7fd5d0, 0.28);
    graphics.fillRect(3, 7, 2, 8);
    graphics.fillRect(19, 7, 2, 8);
  });

  drawTexture(scene, 'cassette', 18, 12, (graphics) => {
    graphics.fillStyle(0x171426, 1);
    graphics.fillRect(1, 2, 16, 8);
    graphics.fillStyle(0x58437a, 1);
    graphics.fillRect(2, 1, 14, 2);
    graphics.fillStyle(0xc49d4f, 1);
    graphics.fillRect(3, 4, 12, 1);
    graphics.fillStyle(0x252034, 1);
    graphics.fillCircle(6, 8, 2);
    graphics.fillCircle(12, 8, 2);
    graphics.fillStyle(0xcbe7d2, 0.65);
    graphics.fillRect(8, 6, 2, 1);
  });

  drawTexture(scene, 'final-card', 20, 14, (graphics) => {
    graphics.fillStyle(0x1c1625, 1);
    graphics.fillRect(1, 1, 18, 12);
    graphics.lineStyle(1, 0xd9b45f, 1);
    graphics.strokeRect(1.5, 1.5, 17, 11);
    graphics.fillStyle(0xd9b45f, 0.8);
    graphics.fillRect(4, 4, 11, 1);
    graphics.fillRect(4, 7, 8, 1);
    graphics.fillRect(4, 10, 5, 1);
  });

  drawTexture(scene, 'candle-flame', 8, 14, (graphics) => {
    graphics.fillStyle(0x7a3d25, 1);
    graphics.fillRect(2, 5, 4, 8);
    graphics.fillStyle(0xf0b94f, 1);
    graphics.fillRect(3, 1, 2, 7);
    graphics.fillStyle(0xffe5a2, 1);
    graphics.fillRect(4, 3, 1, 4);
    graphics.fillStyle(0xe3a64b, 1);
    graphics.fillRect(1, 12, 6, 2);
  });

  drawTexture(scene, 'spark', 3, 3, (graphics) => {
    graphics.fillStyle(0xd9b45f, 1);
    graphics.fillRect(1, 0, 1, 3);
    graphics.fillRect(0, 1, 3, 1);
  });
}

function drawTexture(scene: Phaser.Scene, key: string, width: number, height: number, draw: DrawTexture): void {
  if (scene.textures.exists(key)) return;
  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(graphics);
  graphics.generateTexture(key, width, height);
  graphics.destroy();
}
