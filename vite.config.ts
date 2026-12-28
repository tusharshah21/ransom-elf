import { defineConfig } from 'vite';
export default defineConfig({ root: 'web', build: { outDir: '../dist', emptyOutDir: true, chunkSizeWarningLimit: 900, rollupOptions: { input: ['web/index.html', 'web/proof.html'] } } });
