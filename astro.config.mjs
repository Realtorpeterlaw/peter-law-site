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
  // cssTarget: keep phone-size rules in the long-standing form (max-width: 720px). Without it the
  // build writes them as (width <= 720px), which iPhones on iOS 16.3 or older ignore, so those
  // phones got the desktop layout. Checked by tests/smoke.spec.ts.
  vite: { build: { cssCodeSplit: true, assetsInlineLimit: 0, cssTarget: ['chrome87', 'edge88', 'firefox78', 'safari14'] } },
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
