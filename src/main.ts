import Phaser from 'phaser';

import { RENDER_HEIGHT, RENDER_WIDTH } from './config/game';
import { GameScene } from './scenes/GameScene';
import './styles.css';

const gameRoot = document.querySelector<HTMLElement>('#game-root');

if (!gameRoot) {
  throw new Error('CatCast failed to start: #game-root was not found.');
}

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.CANVAS,
  parent: gameRoot,
  // A real 2560 x 1440 backing store keeps illustration edges clean on 2K
  // displays. GameScene maps its stable 1280 x 720 world over it at 2x.
  width: RENDER_WIDTH,
  height: RENDER_HEIGHT,
  backgroundColor: '#dbeee8',
  scene: [GameScene],
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: RENDER_WIDTH,
    height: RENDER_HEIGHT,
    autoRound: true,
  },
  render: {
    antialias: true,
    pixelArt: false,
    roundPixels: false,
    transparent: false,
    clearBeforeRender: true,
  },
  fps: {
    target: 60,
    forceSetTimeOut: false,
    smoothStep: true,
  },
};

const game = new Phaser.Game(config);

// Vite hot updates can re-run this module. Destroy the previous instance so
// development never accumulates duplicate canvases or animation loops.
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    game.destroy(true);
  });
}
