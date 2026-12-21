import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';
import DOMPurify from 'isomorphic-dompurify';

export interface NewsEntry {
  id: string;
  data: {
    title: string;
    description: string;
    pubDate: Date;
    cover?: string;
    gallery: string[];
  };
  rendered: {
    html: string;
  };
}

const newsDir = path.join(process.cwd(), 'src', 'content', 'news');

const parseNewsFile = async (fileName: string): Promise<NewsEntry> => {
  const id = fileName.replace(/\.md$/, '');
  const raw = await fs.readFile(path.join(newsDir, fileName), 'utf-8');
  const { data, content } = matter(raw);

  const rawHtml = await marked.parse(content, { gfm: true, breaks: true });
  const cleanHtml = DOMPurify.sanitize(rawHtml, {
    ADD_TAGS: ['u', 'span', 'img'],
    ADD_ATTR: ['style', 'class', 'src', 'alt', 'title', 'loading'],
  });

  return {
    id,
    data: {
      title: String(data.title ?? 'Без заголовка'),
      description: String(data.description ?? ''),
      pubDate: data.pubDate ? new Date(data.pubDate) : new Date(),
      cover: typeof data.cover === 'string' && data.cover ? data.cover : undefined,
      gallery: Array.isArray(data.gallery) ? data.gallery.map(String) : [],
    },
    rendered: {
      html: cleanHtml,
    },
  };
};

export const getAllNews = async (): Promise<NewsEntry[]> => {
  try {
    await fs.mkdir(newsDir, { recursive: true });
    const files = await fs.readdir(newsDir);
    const mdFiles = files.filter((f) => f.endsWith('.md'));

    const entries = await Promise.all(mdFiles.map((file) => parseNewsFile(file)));
    return entries.sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());
  } catch (err) {
    console.error('Ошибка чтения новостей:', err);
    return [];
  }
};

export const getNewsBySlug = async (slug: string): Promise<NewsEntry | null> => {
  try {
    const safeId = path.basename(slug);
    return await parseNewsFile(`${safeId}.md`);
  } catch {
    return null;
  }
};
