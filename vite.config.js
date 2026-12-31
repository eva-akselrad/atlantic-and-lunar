import { defineConfig } from 'vite';
export default defineConfig({ build: { target: 'es2022', outDir: 'dist', chunkSizeWarningLimit: 1200 }, server: { port: 5199, strictPort: true, host: '127.0.0.1' } });
