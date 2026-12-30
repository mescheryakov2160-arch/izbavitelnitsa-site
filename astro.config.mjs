// @ts-check
import { defineConfig, envField } from 'astro/config';
import node from '@astrojs/node';

// https://astro.build
export default defineConfig({
  site: 'https://izbavitelnitsa.ru',
  adapter: node({
    mode: 'standalone',
  }),
  security: {
    actionBodySizeLimit: 50 * 1024 * 1024, // 50 МБ для загрузки фото
    allowedDomains: [
      { hostname: 'izbavitelnitsa.ru', protocol: 'https' },
      { hostname: 'www.izbavitelnitsa.ru', protocol: 'https' },
      { hostname: '**.myjino.ru', protocol: 'https' },
      { hostname: '**.myjino.ru', protocol: 'http' },
      { hostname: '**.amvera.io', protocol: 'https' },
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
