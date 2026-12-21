import type { LiveLoader } from 'astro/loaders';
import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';
import DOMPurify from 'isomorphic-dompurify';

export interface NewsData {
  title: string;
  description: string;
  pubDate: Date;
  cover?: string;
  gallery?: string[];
}

const newsDir = path.join(process.cwd(), 'src', 'content', 'news');

const parseNewsFile = async (fileName: string) => {
  const id = fileName.replace(/\.md$/, '');
  const fullPath = path.join(newsDir, fileName);
  const raw = await fs.readFile(fullPath, 'utf-8');
  const { data, content } = matter(raw);

  const rawHtml = await marked.parse(content, { gfm: true, breaks: true });
  const cleanHtml = DOMPurify.sanitize(rawHtml, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['style', 'class'], // Разрешаем цвет, размер шрифта и inline-pic из редактора
  });

  return {
    id,
    data: {
      title: String(data.title ?? 'Без заголовка'),
      description: String(data.description ?? ''),
      pubDate: data.pubDate ? new Date(data.pubDate) : new Date(),
      cover: typeof data.cover === 'string' ? data.cover : undefined,
      gallery: Array.isArray(data.gallery) ? data.gallery.map(String) : [],
    },
    rendered: {
      html: cleanHtml,
    },
  };
};

export function newsLiveLoader(): LiveLoader<NewsData> {
  return {
    name: 'news-live-loader',
    loadCollection: async () => {
      try {
        await fs.mkdir(newsDir, { recursive: true });
        const files = await fs.readdir(newsDir);
        const mdFiles = files.filter((f) => f.endsWith('.md'));

        const entries = await Promise.all(mdFiles.map((file) => parseNewsFile(file)));
        entries.sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());

        return { entries };
      } catch (error) {
        return {
          error: error instanceof Error ? error : new Error('Ошибка чтения папки новостей'),
        };
      }
    },
    loadEntry: async ({ filter }) => {
      const id = typeof filter === 'string' ? filter : (filter as { id?: string })?.id;
      if (!id) return undefined;

      const safeId = path.basename(id);
      try {
        return await parseNewsFile(`${safeId}.md`);
      } catch {
        return undefined;
      }
    },
  };
}
