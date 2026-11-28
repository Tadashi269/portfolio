// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  // Change this to your real domain once deployed (used for sitemap + social cards)
  site: 'https://your-portfolio.vercel.app',
  integrations: [sitemap()],
  // Cast: tailwind and astro ship different vite type versions (runtime is fine)
  vite: { plugins: [/** @type {any} */ (tailwindcss())] },
});
