import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';
import DOMPurify from 'isomorphic-dompurify';

export interface ScheduleMonth {
  id: string;
  monthTitle: string;
  isActive: boolean;
  order: number;
  sheet1Url?: string;
  sheet2Url?: string;
  pdfUrl?: string;
  rawBody: string;
  htmlBody: string;
}

const schedulesDir = path.join(process.cwd(), 'src', 'content', 'schedules');

const parseScheduleFile = async (fileName: string): Promise<ScheduleMonth> => {
  const id = fileName.replace(/\.md$/, '');
  const raw = await fs.readFile(path.join(schedulesDir, fileName), 'utf-8');
  const { data, content } = matter(raw);

  const rawHtml = content.trim()
    ? await marked.parse(content, { gfm: true, breaks: true })
    : '';
  const cleanHtml = rawHtml
    ? DOMPurify.sanitize(rawHtml, { USE_PROFILES: { html: true } })
    : '';

  return {
    id,
    monthTitle: String(data.monthTitle ?? 'Расписание на месяц'),
    isActive: data.isActive !== false,
    order: Number(data.order ?? 10),
    sheet1Url: typeof data.sheet1Url === 'string' && data.sheet1Url ? data.sheet1Url : undefined,
    sheet2Url: typeof data.sheet2Url === 'string' && data.sheet2Url ? data.sheet2Url : undefined,
    pdfUrl: typeof data.pdfUrl === 'string' && data.pdfUrl ? data.pdfUrl : undefined,
    rawBody: content.trim(),
    htmlBody: cleanHtml,
  };
};

export const getAllSchedules = async (): Promise<ScheduleMonth[]> => {
  try {
    await fs.mkdir(schedulesDir, { recursive: true });
    const files = await fs.readdir(schedulesDir);
    const mdFiles = files.filter((f) => f.endsWith('.md'));

    const items = await Promise.all(mdFiles.map((file) => parseScheduleFile(file)));
    return items.sort((a, b) => a.order - b.order);
  } catch (err) {
    console.error('Ошибка чтения расписаний:', err);
    return [];
  }
};

export const getActiveSchedules = async (): Promise<ScheduleMonth[]> => {
  const all = await getAllSchedules();
  return all.filter((item) => item.isActive);
};

export const getScheduleById = async (id: string): Promise<ScheduleMonth | null> => {
  try {
    const safeId = path.basename(id);
    return await parseScheduleFile(`${safeId}.md`);
  } catch {
    return null;
  }
};
