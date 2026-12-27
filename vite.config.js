import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // Chemins relatifs : l'app est servie dans un sous-dossier par GitHub Pages.
  base: './',
  define: { __VERSION_BUILD__: JSON.stringify(new Date().toISOString()) },
  plugins: [
    react(),
    VitePWA({
      // « prompt » et non « autoUpdate » : un rechargement automatique ferait
      // perdre une note de journal en cours de saisie.
      registerType: 'prompt',
      injectRegister: null,
      workbox: { globPatterns: ['**/*.{js,css,html,png,woff2}'], navigateFallback: 'index.html' },
      manifest: {
        name: 'CAJAC-Jardin',
        short_name: 'CAJAC-Jardin',
        description: 'Quoi faire au jardin, arbre par arbre, selon la météo.',
        lang: 'fr',
        start_url: '.',
        display: 'standalone',
        background_color: '#1c4a35',
        theme_color: '#1c4a35',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
