import path from 'node:path';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {tanstackRouter} from '@tanstack/router-plugin/vite';

export default defineConfig({
  plugins: [
    // File-based routes (ADR 0011); must run before the React plugin.
    tanstackRouter({target: 'react', autoCodeSplitting: true}),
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
  // Routes are code-split, so Vite's startup scan misses deps used only in lazy chunks;
  // pre-bundle them to avoid a mid-session re-optimisation (page reload).
  optimizeDeps: {
    include: [
      '@base-ui/react/button',
      '@base-ui/react/checkbox',
      '@base-ui/react/menu',
      'class-variance-authority',
      'clsx',
      'tailwind-merge',
      'sonner',
    ],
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
