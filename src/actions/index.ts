import { defineAction, ActionError } from 'astro:actions';
import { z } from 'astro/zod';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import matter from 'gray-matter';
import { PDFDocument } from 'pdf-lib';

const schedulesDir = path.join(process.cwd(), 'src', 'content', 'schedules');


const newsDir = path.join(process.cwd(), 'src', 'content', 'news');
const parishContentDir = path.join(process.cwd(), 'src', 'content', 'parish');
const announcementsDir = path.join(process.cwd(), 'src', 'content', 'announcements');


const publicDir = path.join(process.cwd(), 'public');
const distClientDir = path.join(process.cwd(), 'dist', 'client');

// Сохраняет файл в public/ и дублирует в dist/client/ (если проект собран в продакшен)
const writePublicFile = async (relativeUrlPath: string, data: Buffer) => {
  const cleanPath = relativeUrlPath.replace(/^\/+/, '');
  const publicTarget = path.join(publicDir, cleanPath);

  await fs.mkdir(path.dirname(publicTarget), { recursive: true });
  await fs.writeFile(publicTarget, data);

  try {
    await fs.access(distClientDir);
    const distTarget = path.join(distClientDir, cleanPath);
    await fs.mkdir(path.dirname(distTarget), { recursive: true });
    await fs.writeFile(distTarget, data);
  } catch {
    // Папки dist/client нет (идет режим разработки npm run dev)
  }
};

// Удаляет отдельный файл из public/ и dist/client/
const removePublicFile = async (relativeUrlPath?: string) => {
  if (!relativeUrlPath || !relativeUrlPath.startsWith('/uploads/')) return;
  const cleanPath = relativeUrlPath.replace(/^\/+/, '');

  await fs.unlink(path.join(publicDir, cleanPath)).catch(() => {});
  await fs.unlink(path.join(distClientDir, cleanPath)).catch(() => {});
};

// Удаляет папку целиком (например, при удалении новости) из public/ и dist/client/
const removePublicDir = async (relativeDirPath: string) => {
  if (!relativeDirPath.startsWith('/uploads/')) return;
  const cleanPath = relativeDirPath.replace(/^\/+/, '');

  await fs.rm(path.join(publicDir, cleanPath), { recursive: true, force: true }).catch(() => {});
  await fs.rm(path.join(distClientDir, cleanPath), { recursive: true, force: true }).catch(() => {});
};

// Конвертирует изображение новости в WebP и сохраняет в папку новости
const saveNewsAsWebp = async (file: File, slug: string, prefix: string): Promise<string> => {
  const safeSlug = path.basename(slug);
  const fileName = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.webp`;
  const relativeUrl = `/uploads/news/${safeSlug}/${fileName}`;
  const arrayBuffer = await file.arrayBuffer();

  const webpBuffer = await sharp(Buffer.from(arrayBuffer))
    .rotate()
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();

  await writePublicFile(relativeUrl, webpBuffer);
  return relativeUrl;
};

// Схема одного священнослужителя
const clergyMemberSchema = z.object({
  role: z.string().min(1),
  fullName: z.string().min(1),
  birthDate: z.string().optional().default(''),
  deaconOrdination: z.string().optional().default(''),
  deaconBishop: z.string().optional().default(''),
  priestOrdination: z.string().optional().default(''),
  priestBishop: z.string().optional().default(''),
  awards: z.string().optional().default(''),
  spiritualEdu: z.string().optional().default(''),
  secularEdu: z.string().optional().default(''),
  photo: z.string().optional().default(''),
});

// Сборка содержимого .md файла новости
const buildMarkdown = (data: {
  title: string;
  description: string;
  pubDate: string;
  cover?: string;
  gallery?: string[];
  body: string;
}) => {
  const escapeYaml = (str: string) => str.replace(/"/g, '\\"');
  const galleryYaml =
    data.gallery && data.gallery.length > 0
      ? `gallery:\n${data.gallery.map((p) => `  - "${p}"`).join('\n')}`
      : '';

  return [
    '---',
    `title: "${escapeYaml(data.title)}"`,
    `description: "${escapeYaml(data.description)}"`,
    `pubDate: ${data.pubDate}`,
    data.cover ? `cover: "${data.cover}"` : '',
    galleryYaml,
    '---',
    '',
    data.body,
  ]
    .filter(Boolean)
    .join('\n');
};

// Собирает многостраничный PDF формата A4 из 1 или 2 изображений листов расписания
const buildSchedulePdf = async (imageUrls: string[]): Promise<Buffer | null> => {
  if (imageUrls.length === 0) return null;

  const pdfDoc = await PDFDocument.create();
  // Стандартный лист A4 в пунктах (595.28 x 841.89)
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 20;

  for (const relUrl of imageUrls) {
    const diskPath = path.join(process.cwd(), 'public', relUrl.replace(/^\/+/, ''));
    let imgBuffer: Buffer;
    try {
      imgBuffer = await fs.readFile(diskPath);
    } catch {
      continue;
    }

    // Конвертируем webp в PNG через sharp, так как pdf-lib встраивает PNG и JPEG
    const pngBuffer = await sharp(imgBuffer).png().toBuffer();
    const embeddedImg = await pdfDoc.embedPng(pngBuffer);

    const page = pdfDoc.addPage([pageWidth, pageHeight]);
    const maxW = pageWidth - margin * 2;
    const maxH = pageHeight - margin * 2;

    const scale = Math.min(maxW / embeddedImg.width, maxH / embeddedImg.height);
    const drawW = embeddedImg.width * scale;
    const drawH = embeddedImg.height * scale;

    page.drawImage(embeddedImg, {
      x: (pageWidth - drawW) / 2,
      y: (pageHeight - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  if (pdfDoc.getPageCount() === 0) return null;
  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
};


export const server = {
  // 1. Создание новости
  createNews: defineAction({
    accept: 'form',
    input: z.object({
      title: z.string().min(1, 'Введите заголовок'),
      slug: z.string().min(1).regex(/^[a-z0-9-]+$/, 'Только латиница, цифры и дефис'),
      description: z.string().min(1, 'Введите описание'),
      pubDate: z.string().min(1, 'Укажите дату'),
      body: z.string().min(1, 'Введите текст новости'),
      image: z.instanceof(File).optional(),
      gallery: z.array(z.instanceof(File)).optional().default([]),
    }),
    handler: async (input) => {
      const mdFilePath = path.join(newsDir, `${input.slug}.md`);

      try {
        await fs.access(mdFilePath);
        throw new ActionError({ code: 'CONFLICT', message: `Slug "${input.slug}" уже занят` });
      } catch (e) {
        if (e instanceof ActionError) throw e;
      }

      let coverPath = '';
      if (input.image && input.image.size > 0) {
        coverPath = await saveNewsAsWebp(input.image, input.slug, 'cover');
      }

      const galleryPaths: string[] = [];
      for (const [index, file] of input.gallery.entries()) {
        if (file && file.size > 0) {
          galleryPaths.push(await saveNewsAsWebp(file, input.slug, `gal-${index + 1}`));
        }
      }

      const mdContent = buildMarkdown({
        title: input.title,
        description: input.description,
        pubDate: input.pubDate,
        cover: coverPath,
        gallery: galleryPaths,
        body: input.body,
      });

      await fs.mkdir(newsDir, { recursive: true });
      await fs.writeFile(mdFilePath, mdContent, 'utf-8');

      return { success: true, slug: input.slug };
    },
  }),

  // 2. Редактирование новости
  updateNews: defineAction({
    accept: 'form',
    input: z.object({
      slug: z.string().min(1).regex(/^[a-z0-9-]+$/),
      title: z.string().min(1, 'Введите заголовок'),
      description: z.string().min(1, 'Введите описание'),
      pubDate: z.string().min(1, 'Укажите дату'),
      body: z.string().min(1, 'Введите текст новости'),
      removeCover: z.string().optional(),
      image: z.instanceof(File).optional(),
      keptGallery: z.array(z.string()).optional().default([]),
      newGallery: z.array(z.instanceof(File)).optional().default([]),
    }),
    handler: async (input) => {
      const safeSlug = path.basename(input.slug);
      const mdFilePath = path.join(newsDir, `${safeSlug}.md`);

      let raw: string;
      try {
        raw = await fs.readFile(mdFilePath, 'utf-8');
      } catch {
        throw new ActionError({ code: 'NOT_FOUND', message: 'Новость не найдена' });
      }

      const { data: oldData } = matter(raw);

      let finalCover = typeof oldData.cover === 'string' ? oldData.cover : '';

      if (input.removeCover === '1' && finalCover) {
        await removePublicFile(finalCover);
        finalCover = '';
      }

      if (input.image && input.image.size > 0) {
        if (finalCover) await removePublicFile(finalCover);
        finalCover = await saveNewsAsWebp(input.image, safeSlug, 'cover');
      }

      const oldGallery: string[] = Array.isArray(oldData.gallery) ? oldData.gallery : [];
      for (const oldImg of oldGallery) {
        if (!input.keptGallery.includes(oldImg)) {
          await removePublicFile(oldImg);
        }
      }

      const finalGallery = [...input.keptGallery];
      for (const [index, file] of input.newGallery.entries()) {
        if (file && file.size > 0) {
          finalGallery.push(await saveNewsAsWebp(file, safeSlug, `gal-${index + 1}`));
        }
      }

      const mdContent = buildMarkdown({
        title: input.title,
        description: input.description,
        pubDate: input.pubDate,
        cover: finalCover,
        gallery: finalGallery,
        body: input.body,
      });

      await fs.writeFile(mdFilePath, mdContent, 'utf-8');

      return { success: true, slug: safeSlug };
    },
  }),

  // 3. Удаление новости вместе со всеми картинками
  deleteNews: defineAction({
    accept: 'form',
    input: z.object({
      slug: z.string().min(1).regex(/^[a-z0-9-]+$/),
    }),
    handler: async (input) => {
      const safeSlug = path.basename(input.slug);
      const mdFilePath = path.join(newsDir, `${safeSlug}.md`);

      try {
        await fs.unlink(mdFilePath);
        await removePublicDir(`/uploads/news/${safeSlug}`);
      } catch {
        throw new ActionError({ code: 'NOT_FOUND', message: 'Не удалось удалить новость' });
      }

      return { deleted: safeSlug };
    },
  }),
  // 4. Загрузка встроенного изображения в текст новости
  uploadInlineImage: defineAction({
    accept: 'form',
    input: z.object({
      slug: z.string().min(1).regex(/^[a-z0-9-]+$/, 'Сначала укажите корректный slug'),
      file: z.instanceof(File),
      mode: z.enum(['block', 'inline']).optional().default('block'),
    }),
    handler: async (input) => {
      if (!input.file || input.file.size === 0) {
        throw new ActionError({ code: 'BAD_REQUEST', message: 'Файл не выбран' });
      }

      const safeSlug = path.basename(input.slug);
      const prefix = input.mode === 'inline' ? 'icon' : 'inline';
      const fileName = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.webp`;
      const relativeUrl = `/uploads/news/${safeSlug}/${fileName}`;
      const arrayBuffer = await input.file.arrayBuffer();

      const resizeOptions =
        input.mode === 'inline'
          ? { width: 160, height: 160, fit: 'inside' as const, withoutEnlargement: true }
          : { width: 1600, withoutEnlargement: true };

      const webpBuffer = await sharp(Buffer.from(arrayBuffer))
        .rotate()
        .resize(resizeOptions)
        .webp({ quality: 85 })
        .toBuffer();

      await writePublicFile(relativeUrl, webpBuffer);

      const snippet =
        input.mode === 'inline'
          ? `<img src="${relativeUrl}" alt="" class="inline-pic" />`
          : `\n![Изображение](${relativeUrl})\n`;

      return { url: relativeUrl, markdown: snippet };
    },
  }),


    // 5. Создание и редактирование месяца расписания (1 или 2 листа + авто-PDF)
  saveSchedule: defineAction({
    accept: 'form',
    input: z.object({
      id: z
        .string()
        .nullable()
        .optional()
        .transform((val) => val ?? ''),
      monthTitle: z.string().min(1, 'Укажите месяц и год (например: Декабрь 2026)'),
      isActive: z.string().nullable().optional(),
      order: z.coerce.number().optional().default(10),
      body: z
        .string()
        .nullable()
        .optional()
        .transform((val) => val ?? ''),
      sheet1: z.instanceof(File).optional(),
      sheet2: z.instanceof(File).optional(),
      removeSheet1: z.string().nullable().optional(),
      removeSheet2: z.string().nullable().optional(),
    }),
    handler: async (input) => {
      await fs.mkdir(schedulesDir, { recursive: true });

      const safeId = input.id
        ? path.basename(input.id).replace(/[^a-z0-9-]/gi, '')
        : `sch-${Date.now()}`;
      const mdPath = path.join(schedulesDir, `${safeId}.md`);

      let oldData: Record<string, any> = {};
      try {
        const raw = await fs.readFile(mdPath, 'utf-8');
        oldData = matter(raw).data;
      } catch {}

      let sheet1Url = typeof oldData.sheet1Url === 'string' ? oldData.sheet1Url : '';
      let sheet2Url = typeof oldData.sheet2Url === 'string' ? oldData.sheet2Url : '';
      let pdfUrl = typeof oldData.pdfUrl === 'string' ? oldData.pdfUrl : '';

      if (input.removeSheet1 === '1' && sheet1Url) {
        await removePublicFile(sheet1Url);
        sheet1Url = '';
      }
      if (input.removeSheet2 === '1' && sheet2Url) {
        await removePublicFile(sheet2Url);
        sheet2Url = '';
      }

      // Лист 1
      if (input.sheet1 && input.sheet1.size > 0) {
        if (sheet1Url) await removePublicFile(sheet1Url);
        const fileName = `${safeId}-s1-${Date.now()}.webp`;
        const relativeUrl = `/uploads/parish/schedule/${fileName}`;
        const buf = Buffer.from(await input.sheet1.arrayBuffer());

        const webpBuffer = await sharp(buf)
          .rotate()
          .resize({ width: 2000, withoutEnlargement: true })
          .webp({ quality: 90 })
          .toBuffer();

        await writePublicFile(relativeUrl, webpBuffer);
        sheet1Url = relativeUrl;
      }

      // Лист 2
      if (input.sheet2 && input.sheet2.size > 0) {
        if (sheet2Url) await removePublicFile(sheet2Url);
        const fileName = `${safeId}-s2-${Date.now()}.webp`;
        const relativeUrl = `/uploads/parish/schedule/${fileName}`;
        const buf = Buffer.from(await input.sheet2.arrayBuffer());

        const webpBuffer = await sharp(buf)
          .rotate()
          .resize({ width: 2000, withoutEnlargement: true })
          .webp({ quality: 90 })
          .toBuffer();

        await writePublicFile(relativeUrl, webpBuffer);
        sheet2Url = relativeUrl;
      }

      // Автоматически пересобираем PDF из актуальных листов
      if (pdfUrl) {
        await removePublicFile(pdfUrl);
        pdfUrl = '';
      }

      const activeSheets = [sheet1Url, sheet2Url].filter(Boolean);
      if (activeSheets.length > 0) {
        const pdfBuffer = await buildSchedulePdf(activeSheets);
        if (pdfBuffer) {
          const pdfRelUrl = `/uploads/parish/schedule/${safeId}-${Date.now()}.pdf`;
          await writePublicFile(pdfRelUrl, pdfBuffer);
          pdfUrl = pdfRelUrl;
        }
      }

      const mdContent = matter.stringify(input.body, {
        monthTitle: input.monthTitle,
        isActive: input.isActive === '1',
        order: input.order,
        sheet1Url,
        sheet2Url,
        pdfUrl,
        updatedAt: new Date().toISOString(),
      });

      await fs.writeFile(mdPath, mdContent, 'utf-8');
      return { success: true, id: safeId };
    },
  }),

  // Переключение видимости расписания (скрыть прошедший месяц)
  toggleSchedule: defineAction({
    accept: 'form',
    input: z.object({
      id: z.string().min(1),
    }),
    handler: async (input) => {
      const safeId = path.basename(input.id).replace(/[^a-z0-9-]/gi, '');
      const mdPath = path.join(schedulesDir, `${safeId}.md`);

      let raw: string;
      try {
        raw = await fs.readFile(mdPath, 'utf-8');
      } catch {
        throw new ActionError({ code: 'NOT_FOUND', message: 'Расписание не найдено' });
      }

      const parsed = matter(raw);
      const nextState = !Boolean(parsed.data.isActive);

      const mdContent = matter.stringify(parsed.content, {
        ...parsed.data,
        isActive: nextState,
        updatedAt: new Date().toISOString(),
      });

      await fs.writeFile(mdPath, mdContent, 'utf-8');
      return { success: true, isActive: nextState };
    },
  }),

  // Удаление расписания месяца вместе со всеми файлами и PDF
  deleteSchedule: defineAction({
    accept: 'form',
    input: z.object({
      id: z.string().min(1),
    }),
    handler: async (input) => {
      const safeId = path.basename(input.id).replace(/[^a-z0-9-]/gi, '');
      const mdPath = path.join(schedulesDir, `${safeId}.md`);

      try {
        const raw = await fs.readFile(mdPath, 'utf-8');
        const { data } = matter(raw);
        if (typeof data.sheet1Url === 'string') await removePublicFile(data.sheet1Url);
        if (typeof data.sheet2Url === 'string') await removePublicFile(data.sheet2Url);
        if (typeof data.pdfUrl === 'string') await removePublicFile(data.pdfUrl);
        await fs.unlink(mdPath);
      } catch {
        throw new ActionError({ code: 'NOT_FOUND', message: 'Не удалось удалить расписание' });
      }

      return { deleted: safeId };
    },
  }),


  // 6. Сохранение страницы "Духовенство храма"
  saveClergy: defineAction({
    accept: 'form',
    input: z.object({
      membersJson: z.string().min(2),
      photos: z.array(z.instanceof(File)).optional().default([]),
      photoIndexes: z.array(z.string()).optional().default([]),
    }),
    handler: async (input) => {
      await fs.mkdir(parishContentDir, { recursive: true });

      const parsedRaw = JSON.parse(input.membersJson);
      const members = z.array(clergyMemberSchema).parse(parsedRaw);

      for (let i = 0; i < input.photos.length; i++) {
        const file = input.photos[i];
        const targetIndex = Number(input.photoIndexes[i]);
        if (file && file.size > 0 && !Number.isNaN(targetIndex) && members[targetIndex]) {
          const oldPhoto = members[targetIndex].photo;
          if (oldPhoto && oldPhoto.startsWith('/uploads/parish/clergy/')) {
            await removePublicFile(oldPhoto);
          }

          const fileName = `clergy-${targetIndex}-${Date.now()}.webp`;
          const relativeUrl = `/uploads/parish/clergy/${fileName}`;
          const buf = Buffer.from(await file.arrayBuffer());

          const webpBuffer = await sharp(buf)
            .rotate()
            .resize({ width: 900, withoutEnlargement: true })
            .webp({ quality: 85 })
            .toBuffer();

          await writePublicFile(relativeUrl, webpBuffer);
          members[targetIndex].photo = relativeUrl;
        }
      }

      const mdPath = path.join(parishContentDir, 'clergy.md');
      const mdContent = matter.stringify('', {
        members,
        updatedAt: new Date().toISOString(),
      });

      await fs.writeFile(mdPath, mdContent, 'utf-8');
      return { success: true };
    },
  }),
    // 7. Создание и редактирование объявления на главную
  saveAnnouncement: defineAction({
    accept: 'form',
          input: z
      .object({
        id: z
          .string()
          .nullable()
          .optional()
          .transform((val) => val ?? ''),
        title: z.string().min(1, 'Введите название объявления'),
        isActive: z.string().nullable().optional(),
        order: z.coerce.number().optional().default(10),
        bgType: z.enum(['color', 'image']).optional().default('color'),
        bgColor: z
          .string()
          .nullable()
          .optional()
          .transform((val) => val || '#fffdf7'),
        imagePosition: z.string().nullable().optional().default('center'),
        imageFit: z.enum(['contain', 'cover']).optional().default('contain'),
        body: z
          .string()
          .nullable()
          .optional()
          .transform((val) => val ?? ''),
        image: z.instanceof(File).optional(),
        bgImage: z.instanceof(File).optional(),
        removeImage: z.string().nullable().optional(),
        removeBgImage: z.string().nullable().optional(),
      }),


    handler: async (input) => {
      await fs.mkdir(announcementsDir, { recursive: true });

      const safeId = input.id
        ? path.basename(input.id).replace(/[^a-z0-9-]/gi, '')
        : `ann-${Date.now()}`;
      const mdPath = path.join(announcementsDir, `${safeId}.md`);

      let oldData: Record<string, any> = {};
      try {
        const raw = await fs.readFile(mdPath, 'utf-8');
        oldData = matter(raw).data;
      } catch {}

      let imageUrl = typeof oldData.image === 'string' ? oldData.image : '';
      let bgImageUrl = typeof oldData.bgImage === 'string' ? oldData.bgImage : '';

      // Удаление старых изображений по чекбоксам
      if (input.removeImage === '1' && imageUrl) {
        await removePublicFile(imageUrl);
        imageUrl = '';
      }
      if (input.removeBgImage === '1' && bgImageUrl) {
        await removePublicFile(bgImageUrl);
        bgImageUrl = '';
      }

      // Загрузка основной картинки объявления
      if (input.image && input.image.size > 0) {
        if (imageUrl) await removePublicFile(imageUrl);
        const fileName = `${safeId}-img-${Date.now()}.webp`;
        const relativeUrl = `/uploads/announcements/${fileName}`;
        const buf = Buffer.from(await input.image.arrayBuffer());

        const webpBuffer = await sharp(buf)
          .rotate()
          .resize({ width: 1200, withoutEnlargement: true })
          .webp({ quality: 85 })
          .toBuffer();

        await writePublicFile(relativeUrl, webpBuffer);
        imageUrl = relativeUrl;
      }

      // Загрузка фонового изображения баннера
      if (input.bgImage && input.bgImage.size > 0) {
        if (bgImageUrl) await removePublicFile(bgImageUrl);
        const fileName = `${safeId}-bg-${Date.now()}.webp`;
        const relativeUrl = `/uploads/announcements/${fileName}`;
        const buf = Buffer.from(await input.bgImage.arrayBuffer());

        const webpBuffer = await sharp(buf)
          .rotate()
          .resize({ width: 1600, withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer();

        await writePublicFile(relativeUrl, webpBuffer);
        bgImageUrl = relativeUrl;
      }

      const mdContent = matter.stringify(input.body, {
        title: input.title,
        isActive: input.isActive === '1',
        order: input.order,
        bgType: input.bgType,
        bgColor: input.bgColor || '#fffdf7',
        image: imageUrl,
        bgImage: bgImageUrl,
        imagePosition: input.imagePosition || 'center',
        imageFit: input.imageFit || 'contain',
        updatedAt: new Date().toISOString(),
      });


      await fs.writeFile(mdPath, mdContent, 'utf-8');
      return { success: true, id: safeId };
    },
  }),

  // 8. Быстрое переключение видимости объявления на главной странице
  toggleAnnouncement: defineAction({
    accept: 'form',
    input: z.object({
      id: z.string().min(1),
    }),
    handler: async (input) => {
      const safeId = path.basename(input.id).replace(/[^a-z0-9-]/gi, '');
      const mdPath = path.join(announcementsDir, `${safeId}.md`);

      let raw: string;
      try {
        raw = await fs.readFile(mdPath, 'utf-8');
      } catch {
        throw new ActionError({ code: 'NOT_FOUND', message: 'Объявление не найдено' });
      }

      const parsed = matter(raw);
      const nextState = !Boolean(parsed.data.isActive);

      const mdContent = matter.stringify(parsed.content, {
        ...parsed.data,
        isActive: nextState,
        updatedAt: new Date().toISOString(),
      });

      await fs.writeFile(mdPath, mdContent, 'utf-8');
      return { success: true, isActive: nextState };
    },
  }),

  // 9. Удаление объявления вместе с его файлами
  deleteAnnouncement: defineAction({
    accept: 'form',
    input: z.object({
      id: z.string().min(1),
    }),
    handler: async (input) => {
      const safeId = path.basename(input.id).replace(/[^a-z0-9-]/gi, '');
      const mdPath = path.join(announcementsDir, `${safeId}.md`);

      try {
        const raw = await fs.readFile(mdPath, 'utf-8');
        const { data } = matter(raw);
        if (typeof data.image === 'string') await removePublicFile(data.image);
        if (typeof data.bgImage === 'string') await removePublicFile(data.bgImage);
        await fs.unlink(mdPath);
      } catch {
        throw new ActionError({ code: 'NOT_FOUND', message: 'Не удалось удалить объявление' });
      }

      return { deleted: safeId };
    },
  }),

};
