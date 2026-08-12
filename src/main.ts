import Phaser from 'phaser';
import { createGame } from './game/Game';
import { AudioSystem } from './game/systems/AudioSystem';
import { CardSystem } from './ui/cards';
import './styles/global.css';
import './ui/cards.css';

const uiRoot = document.querySelector<HTMLDivElement>('#ui-root');
if (!uiRoot) {
  throw new Error('Missing #ui-root mount point.');
}

const cardSystem = new CardSystem({ root: uiRoot });
const audioSystem = new AudioSystem();

createGame(cardSystem, audioSystem);

const touchMessage = document.querySelector<HTMLElement>('.touch-message');
if (touchMessage && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window)) {
  touchMessage.classList.add('touch-message--visible');
}

window.addEventListener('pointerdown', () => audioSystem.unlock(), { once: true });

// Phaser's global namespace is intentionally referenced here so bundlers do not
// tree-shake the library before the game bootstrap has registered its scenes.
void Phaser;
