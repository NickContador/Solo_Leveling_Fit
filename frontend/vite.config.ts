import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  const base = process.env.VITE_BASE || '/';
  return {
    base,
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg'],
        manifest: {
          name: 'Ascend Fit',
          short_name: 'AscendFit',
          description: 'Treino gamificado, gratuito e sem anúncios: missões, XP, níveis, sequência e treinos guiados.',
          theme_color: '#090b13',
          background_color: '#090b13',
          display: 'standalone',
          lang: 'pt-BR',
          start_url: base,
          scope: base,
          icons: [
            { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }
          ]
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          navigateFallback: `${base}index.html`
        }
      })
    ],
    server: {
      port: 5173,
      host: true,
    },
  };
});
