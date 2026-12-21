// @ts-check
import { defineConfig, envField } from 'astro/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import node from '@astrojs/node';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://astro.build/config
export default defineConfig({
  site: 'https://izbavitelnitsa.ru',
  adapter: node({
    mode: 'standalone',
  }),
  security: {
    actionBodySizeLimit: 50 * 1024 * 1024, // 50 МБ для загрузки фото
    // Разрешаем работу экшенов за обратным прокси (Render.com и боевой домен)
    allowedDomains: [
      { hostname: '**.onrender.com', protocol: 'https' },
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
