import { defineConfig } from 'vite';
// bench*.html are for development only and are not part of the build
export default defineConfig({ build: { target: 'es2022', outDir: 'dist', chunkSizeWarningLimit: 1200, rollupOptions: { input: ['index.html', 'shop.html'] } }, server: { port: 5199, strictPort: true, host: '127.0.0.1' } });
