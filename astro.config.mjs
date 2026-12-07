import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import { site } from './src/site.config.mjs';

export default defineConfig({
  site: site.url,
  output: 'server',
  adapter: vercel({
    webAnalytics: { enabled: true },
  }),
  redirects: { '/sermons': '/teachings' },
  integrations: [sitemap({ filter: (page) => !/\/(thanks|sermons)\/?$/.test(page) && (site.giveUrl || !page.includes('/give')) })],
});
