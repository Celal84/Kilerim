import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

const paket = JSON.parse(readFileSync('./package.json', 'utf8'));

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(paket.version) },
  build: { outDir: 'dist', target: 'es2020', chunkSizeWarningLimit: 1500 },
  test: { environment: 'node' },
} as never);
