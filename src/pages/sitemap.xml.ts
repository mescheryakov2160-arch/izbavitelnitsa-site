import type { APIRoute } from 'astro';
import { getAllNews } from '@/lib/news';

export const prerender = false;

const staticPages = [
  { url: '/', changefreq: 'daily', priority: '1.0' },
  { url: '/parish', changefreq: 'weekly', priority: '0.8' },
  { url: '/parish/istoriya-prihoda', changefreq: 'monthly', priority: '0.7' },
  { url: '/parish/istoriya-ikony', changefreq: 'monthly', priority: '0.7' },
  { url: '/parish/duhovenstvo-hrama', changefreq: 'monthly', priority: '0.7' },
  { url: '/parish/raspisanie-bogosluzheniy', changefreq: 'weekly', priority: '0.9' },
  { url: '/news', changefreq: 'daily', priority: '0.9' },
  { url: '/calendar', changefreq: 'daily', priority: '0.7' },
  { url: '/resources', changefreq: 'monthly', priority: '0.6' },
  { url: '/contacts', changefreq: 'monthly', priority: '0.8' },
  { url: '/help', changefreq: 'monthly', priority: '0.8' },
];

export const GET: APIRoute = async ({ site }) => {
  const baseUrl = (site?.toString() || 'https://izbavitelnitsa.ru').replace(/\/$/, '');
  const newsEntries = await getAllNews();

  const staticXml = staticPages
    .map(
      (page) => `
  <url>
    <loc>${baseUrl}${page.url}</loc>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`
    )
    .join('');

  const newsXml = newsEntries
    .map((item) => {
      const lastmod = item.data.pubDate
        ? new Date(item.data.pubDate).toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0];

      return `
  <url>
    <loc>${baseUrl}/news/${encodeURIComponent(item.id)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`;
    })
    .join('');

  const sitemapNs = 'http://' + 'www.sitemaps.org/schemas/sitemap/0.9';

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="${sitemapNs}">${staticXml}${newsXml}
</urlset>`;


  return new Response(xml.trim(), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
