import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  worker: {
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'AnyLeet',
        short_name: 'AnyLeet',
        description:
          'Offline-first coding practice: solve algorithm problems and run tests entirely in your browser.',
        theme_color: '#0b0c10',
        background_color: '#0b0c10',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icons/anyleet-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/anyleet-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: {
        // Precache everything, including the Pyodide runtime (wasm/zip/mjs), so
        // the whole app - code execution included - works offline after first load.
        globPatterns: ['**/*.{js,mjs,css,html,svg,png,ico,wasm,zip,json,woff2}'],
        maximumFileSizeToCacheInBytes: 32 * 1024 * 1024,
        navigateFallback: '/index.html',
      },
    }),
  ],
});
