/**
 * Stable world-space dimensions used by gameplay, layout and hit testing.
 *
 * Keep these at 1280 x 720 even though the renderer uses a larger backing
 * store. That lets all existing scene coordinates remain unchanged.
 */
export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

/**
 * Canvas pixels per game/world unit. Phaser 3.90 does not expose a supported
 * global renderer `resolution` option, so the game uses a real 2K canvas and
 * a matching camera zoom instead.
 */
export const RENDER_SCALE = 2;
export const RENDER_WIDTH = GAME_WIDTH * RENDER_SCALE;
export const RENDER_HEIGHT = GAME_HEIGHT * RENDER_SCALE;

/** Phaser Text objects render to their own internal canvases. */
export const TEXT_RESOLUTION = RENDER_SCALE;
