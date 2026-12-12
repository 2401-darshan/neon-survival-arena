import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the build works from any folder or portal sub-path.
  base: './',
  server: { host: true, port: 5173 },
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // Phaser rarely changes, so keep it in its own long-cached chunk.
        manualChunks: { phaser: ['phaser'] },
      },
    },
  },
});
