import path from 'node:path';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: ['babel-plugin-react-compiler'],
      },
    }),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    // Same origin for SPA and API: no CORS, cookies just work (ADR 0004).
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
  build: {
    outDir: 'build',
  },
});
