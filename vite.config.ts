import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { cors: true, strictPort: true },
  preview: { cors: true, strictPort: true },
  worker: { format: 'es' },
  build: {
    rollupOptions: {
      input: { app: 'index.html', runner: 'runner.html' },
    },
  },
});
