import { defineLiveCollection } from 'astro:content';
import type { LiveLoader } from 'astro/loaders';
import { z } from 'astro/zod';
import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';
import DOMPurify from 'isomorphic-dompurify';

const newsDir = path.join(process.cwd(), 'src', 'content', 'news');

const newsSchema = z.object({
  title: z.string(),
  description: z.string(),
  pubDate: z.coerce.date(),
  cover: z.string().optional(),
  gallery: z.array(z.string()).optional(),
});

type NewsItem = z.infer<typeof newsSchema>;

const renderMarkdown = async (markdown: string): Promise<string> => {
  const rawHtml = await marked.parse(markdown, {
    gfm: true,
    breaks: true,
  });
  return DOMPurify.sanitize(rawHtml, {
    ADD_TAGS: ['u', 'span', 'img'],
    ADD_ATTR: ['style', 'class', 'src', 'alt', 'title', 'loading'],
  });
};

// Явно задаем дженерик { id: string } для filter в loadEntry
const newsLoader: LiveLoader<NewsItem, { id: string }> = {
  name: 'fs-news-loader',
  loadCollection: async () => {
    try {
      await fs.mkdir(newsDir, { recursive: true });
      const files = await fs.readdir(newsDir);
      const mdFiles = files.filter((f) => f.endsWith('.md'));

      const entries = await Promise.all(
        mdFiles.map(async (file) => {
          const id = file.replace(/\.md$/, '');
          const raw = await fs.readFile(path.join(newsDir, file), 'utf-8');
          const { data, content } = matter(raw);
          return {
            id,
            data: newsSchema.parse(data),
            rendered: { html: await renderMarkdown(content) },
          };
        })
      );

      entries.sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());
      return { entries };
    } catch (err) {
      return { error: err instanceof Error ? err : new Error('Ошибка чтения новостей') };
    }
  },
  loadEntry: async ({ filter }) => {
    try {
      const safeId = path.basename(filter.id);
      const filePath = path.join(newsDir, `${safeId}.md`);
      const raw = await fs.readFile(filePath, 'utf-8');
      const { data, content } = matter(raw);

      return {
        id: safeId,
        data: newsSchema.parse(data),
        rendered: { html: await renderMarkdown(content) },
      };
    } catch {
      return undefined;
    }
  },
};

const news = defineLiveCollection({
  schema: newsSchema,
  loader: newsLoader,
});

export const collections = { news };
