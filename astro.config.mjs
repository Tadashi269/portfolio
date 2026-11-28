// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  // Live URL (used for sitemap + social cards). Update if you add a custom domain.
  site: 'https://portfolio-zeta-one-53.vercel.app',
  integrations: [sitemap()],
  // Cast: tailwind and astro ship different vite type versions (runtime is fine)
  vite: { plugins: [/** @type {any} */ (tailwindcss())] },
});
