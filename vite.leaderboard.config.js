import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  base: './',
  build: {
    outDir: 'dist-leaderboard',
    rollupOptions: {
      input: 'leaderboard.html',
    },
  },
  server: {
    port: 3001,
    open: '/leaderboard.html',
  },
});
