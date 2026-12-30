import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  // Deploy under the GitHub Pages project subpath.
  base: command === 'build' ? '/ishara/' : '/',
  // The app has no client-side routes, so unknown paths (including missing
  // /api/v1 files) should return 404 instead of the HTML app shell.
  appType: 'mpa',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
  },
}));
