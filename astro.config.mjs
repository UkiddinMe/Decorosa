// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import svhFallback from './scripts/postcss-svh-fallback.mjs';

// DECOROSA — static site, bilingual IT (default, no prefix) / EN (/en/*).
// View Transitions are enabled per-document via <ClientRouter /> in BaseLayout.
// NOTE: update `site` to the final production domain before launch.
export default defineConfig({
  site: 'https://ukiddinme.github.io',
  base: '/Decorosa',
  output: 'static',
  integrations: [sitemap()],
  vite: { css: { postcss: { plugins: [svhFallback()] } } },
  i18n: {
    defaultLocale: 'it',
    locales: ['it', 'en'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
});
