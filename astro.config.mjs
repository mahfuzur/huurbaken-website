// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// Served from GitHub Pages: https://mahfuzur.github.io/huurbaken-website/
export default defineConfig({
  site: 'https://mahfuzur.github.io',
  base: '/huurbaken-website',
  trailingSlash: 'always',
  build: { format: 'directory' },
  // React only for the Headless UI select islands.
  integrations: [react()],
});
