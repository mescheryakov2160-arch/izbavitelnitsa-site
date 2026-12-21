import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute = ({ url }) => {
  // Автоматически определяем протокол и домен сайта (например, https://izbavitelnitsa.ru)
  const origin = url.origin;

  const robotsTxt = `User-agent: *
Allow: /

# Закрываем административную панель и серверные действия
Disallow: /admin
Disallow: /admin/
Disallow: /_actions/

# Закрываем служебные страницы и дубли с query-параметрами (пагинация и открытые новости в ленте)
Disallow: /404
Disallow: /*?page=
Disallow: /*?news=

# Указываем адрес карты сайта (если будет подключен @astrojs/sitemap)
Sitemap: ${origin}/sitemap-index.xml
`;

  return new Response(robotsTxt, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};
