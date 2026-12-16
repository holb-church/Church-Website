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
  redirects: { '/sermons': '/teachings', '/location': '/visit', '/directions': '/visit' },
  integrations: [sitemap({ filter: (page) => !/\/(thanks|rsvp\/thanks|sermons|location|directions)\/?$/.test(page) && (site.giveUrl || !page.includes('/give')) })],
});
