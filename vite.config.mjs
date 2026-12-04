import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const site = fileURLToPath(new URL('./site/', import.meta.url));

export default defineConfig({
  root: site,
  base: '/dev/',
  publicDir: false,
  server: {
    host: '127.0.0.1',
    strictPort: true,
    fs: { allow: [site] },
  },
});
