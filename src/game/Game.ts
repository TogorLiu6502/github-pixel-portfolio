import Phaser from 'phaser';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from './config/constants';
import { AudioSystem } from './systems/AudioSystem';
import { CardSystem } from '../ui/cards';
import { BootScene } from './scenes/BootScene';
import { PortfolioScene } from './scenes/PortfolioScene';

export function createGame(cardSystem: CardSystem, audioSystem: AudioSystem): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game',
    width: LOGICAL_WIDTH,
    height: LOGICAL_HEIGHT,
    backgroundColor: '#05030b',
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 420 },
        debug: false,
      },
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: LOGICAL_WIDTH,
      height: LOGICAL_HEIGHT,
    },
    scene: [BootScene, PortfolioScene],
    callbacks: {
      preBoot: (game) => {
        game.registry.set('cardSystem', cardSystem);
        game.registry.set('audioSystem', audioSystem);
      },
    },
  };
  return new Phaser.Game(config);
}
