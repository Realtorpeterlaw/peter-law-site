import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';
import lastmod from './src/data/sitemap-lastmod.json' with { type: 'json' };

export default defineConfig({
  site: 'https://www.realtorpeterlaw.com',
  output: 'static',
  adapter: vercel(),
  trailingSlash: 'never',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  vite: { build: { cssCodeSplit: true, assetsInlineLimit: 0 } },
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: 'en',
        locales: {
          en: 'en-CA',
          chinese: 'zh-CN',
          french: 'fr-CA',
        },
      },
      // <lastmod>: real content dates from git history (npm run lastmod), not the build time
      serialize(item) {
        const p = new URL(item.url).pathname.replace(/\/$/, '') || '/';
        if (lastmod[p]) item.lastmod = lastmod[p];
        return item;
      },
      filter: (page) => !page.includes('/contact/thanks') && !/\/apply\/?$/.test(page) && !/\/condo-map\/?$/.test(page),
    }),
  ],
});
