import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute = ({ url }) => {
  const origin = url.origin.replace(/^http:/, 'https:');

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

Host: ${origin}
Sitemap: ${origin}/sitemap.xml
`;

  return new Response(robotsTxt, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};
