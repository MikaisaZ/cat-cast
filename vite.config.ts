import { defineConfig } from 'vite';

export default defineConfig({
  // The game is served by Nginx below the main site's /games/cat-cast/ path.
  // Vite also exposes this value as import.meta.env.BASE_URL, which keeps
  // Phaser's runtime-loaded public assets under the same path.
  base: '/games/cat-cast/',
});
