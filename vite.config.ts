import { defineConfig } from 'vite';

// base './' = relative asset paths, so dist/ works from any static host or subfolder.
export default defineConfig({
  base: './',
  build: { outDir: 'dist', chunkSizeWarningLimit: 2000 },
});
