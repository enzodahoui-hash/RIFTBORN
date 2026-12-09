import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [preact()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { target: 'es2022', sourcemap: false },
  // Local authoritative server (ADR 0010): `npm run server` on 8787. Same-origin /api in dev.
  server: { proxy: { '/api': { target: process.env.RIFTBORN_API ?? 'http://127.0.0.1:8787', changeOrigin: false } } },
});
