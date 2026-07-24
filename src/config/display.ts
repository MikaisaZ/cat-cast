import type Phaser from 'phaser';

import {
  GAME_HEIGHT,
  GAME_WIDTH,
  RENDER_HEIGHT,
  RENDER_SCALE,
  RENDER_WIDTH,
  TEXT_RESOLUTION,
} from './game';

/**
 * Maps the 1280 x 720 design world over the complete 2560 x 1440 renderer.
 * Call this once from a Scene's create method before positioning content.
 */
export function configureDesignCamera(
  camera: Phaser.Cameras.Scene2D.Camera,
): Phaser.Cameras.Scene2D.Camera {
  return camera
    .setViewport(0, 0, RENDER_WIDTH, RENDER_HEIGHT)
    .setZoom(RENDER_SCALE)
    .setBounds(0, 0, GAME_WIDTH, GAME_HEIGHT)
    .centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
}

/**
 * Converts a Scale Manager pointer position back to stable design/world
 * coordinates. Use this for manual geometry checks; Phaser's interactive
 * Game Object hit testing already performs its own camera conversion.
 */
export function pointerToDesignPoint(
  pointer: Phaser.Input.Pointer,
  camera: Phaser.Cameras.Scene2D.Camera,
): Phaser.Math.Vector2 {
  return camera.getWorldPoint(pointer.x, pointer.y);
}

/**
 * Phaser Text uses a private canvas per object. Raising that canvas resolution
 * prevents labels from becoming soft when the main camera renders at 2x.
 */
export function sharpenText<T extends Phaser.GameObjects.Text>(text: T): T {
  // Phaser's Canvas Text renderer divides the backing texture by
  // `frame.source.resolution`. TextStyle#setResolution only rebuilds the
  // private canvas; it does not update that TextureSource value after the
  // Text constructor has run. Without keeping both values in sync, a 2x text
  // canvas is drawn at twice its intended world-space size.
  text.setResolution(TEXT_RESOLUTION);
  text.frame.source.resolution = TEXT_RESOLUTION;
  return text;
}
