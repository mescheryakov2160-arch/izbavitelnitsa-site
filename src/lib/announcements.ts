import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';
import DOMPurify from 'isomorphic-dompurify';

export interface AnnouncementItem {
  id: string;
  title: string;
  isActive: boolean;
  order: number;
  bgType: 'color' | 'image';
  bgColor: string;
  bgImage?: string;
  image?: string;
  imagePosition: string;
  imageFit: 'contain' | 'cover';
  rawBody: string;
  htmlBody: string;
}


const announcementsDir = path.join(process.cwd(), 'src', 'content', 'announcements');

const parseAnnouncement = async (fileName: string): Promise<AnnouncementItem> => {
  const id = fileName.replace(/\.md$/, '');
  const raw = await fs.readFile(path.join(announcementsDir, fileName), 'utf-8');
  const { data, content } = matter(raw);

  const rawHtml = await marked.parse(content, { gfm: true, breaks: true });
  const cleanHtml = DOMPurify.sanitize(rawHtml, {
    ADD_TAGS: ['a', 'u', 'span', 'div', 'img', 'h2', 'h3', 'h4', 'h5', 'ul', 'ol', 'li', 'p', 'strong', 'em', 'br'],
    ADD_ATTR: ['href', 'target', 'rel', 'style', 'class', 'src', 'alt', 'title', 'loading'],
  })
    .replace(/<p>\s*(?=<div\b)/gi, '')
    .replace(/<\/div>\s*<\/p>/gi, '</div>')
    .replace(/<a\b[^>]*href="([^"]*)"[^>]*>[\s\S]*?<a\b[^>]*>([\s\S]*?)<\/a>[\s\S]*?<\/a>/gi, '<a href="$1">$2</a>');



  return {
    id,
    title: String(data.title ?? 'Объявление'),
    isActive: Boolean(data.isActive),
    order: Number(data.order ?? 10),
    bgType: data.bgType === 'image' ? 'image' : 'color',
    bgColor: typeof data.bgColor === 'string' && data.bgColor ? data.bgColor : '#fffdf7',
    bgImage: typeof data.bgImage === 'string' && data.bgImage ? data.bgImage : undefined,
    image: typeof data.image === 'string' && data.image ? data.image : undefined,
    imagePosition: typeof data.imagePosition === 'string' && data.imagePosition ? data.imagePosition : 'center',
    imageFit: data.imageFit === 'cover' ? 'cover' : 'contain',
    rawBody: content.trim(),
    htmlBody: cleanHtml,

  };
};

export const getAllAnnouncements = async (): Promise<AnnouncementItem[]> => {
  try {
    await fs.mkdir(announcementsDir, { recursive: true });
    const files = await fs.readdir(announcementsDir);
    const mdFiles = files.filter((f) => f.endsWith('.md'));

    const items = await Promise.all(mdFiles.map((file) => parseAnnouncement(file)));
    return items.sort((a, b) => a.order - b.order);
  } catch (err) {
    console.error('Ошибка чтения объявлений:', err);
    return [];
  }
};

export const getActiveAnnouncements = async (): Promise<AnnouncementItem[]> => {
  const all = await getAllAnnouncements();
  return all.filter((item) => item.isActive);
};

export const getAnnouncementById = async (id: string): Promise<AnnouncementItem | null> => {
  try {
    const safeId = path.basename(id);
    return await parseAnnouncement(`${safeId}.md`);
  } catch {
    return null;
  }
};

