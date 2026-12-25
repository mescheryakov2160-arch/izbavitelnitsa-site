// @ts-check
import { defineConfig, envField } from 'astro/config';
import node from '@astrojs/node';

// https://astro.build
export default defineConfig({
  // site: 'https://izbavitelnitsa.ru',
  site: 'https://izbavitelnitsa-serandini.msk1.amvera.dev',
  adapter: node({
    mode: 'standalone',
  }),
  security: {
    actionBodySizeLimit: 50 * 1024 * 1024, // 50 МБ для загрузки фото
    allowedDomains: [
      { hostname: '**.amvera.io', protocol: 'https' },
      { hostname: 'izbavitelnitsa.ru', protocol: 'https' },
      { hostname: 'www.izbavitelnitsa.ru', protocol: 'https' },
    ],
  },
  env: {
    schema: {
      ADMIN_USER: envField.string({ context: 'server', access: 'secret' }),
      ADMIN_PASS: envField.string({ context: 'server', access: 'secret' }),
    },
  },
  devToolbar: {
    enabled: false,
  },
  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          loadPaths: ['src/styles'],
          additionalData: `@use "abstracts" as *;\n`,
        },
      },
    },
  },
});
