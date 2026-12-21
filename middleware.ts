import { defineMiddleware } from 'astro:middleware';
import { ADMIN_USER, ADMIN_PASS } from 'astro:env/server';
import crypto from 'node:crypto';

// Безопасное сравнение строк за постоянное время (защита от timing-атак)
const safeCompare = (a: string, b: string): boolean => {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) {
    // Выполняем фиктивное сравнение, чтобы не выдавать длину пароля по времени ответа
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
};

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  // Защищаем все пути /admin и все серверные экшены /_actions
  const isProtected =
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname.startsWith('/_actions/');

  if (!isProtected) {
    return next();
  }

  const authHeader = context.request.headers.get('authorization');

  if (authHeader) {
    const [scheme, encoded] = authHeader.split(' ');
    if (scheme === 'Basic' && encoded) {
      const decoded = Buffer.from(encoded, 'base64').toString('utf-8');
      const separatorIndex = decoded.indexOf(':');

      if (separatorIndex !== -1) {
        const user = decoded.slice(0, separatorIndex);
        const pass = decoded.slice(separatorIndex + 1);

        if (
          ADMIN_USER &&
          ADMIN_PASS &&
          safeCompare(user, ADMIN_USER) &&
          safeCompare(pass, ADMIN_PASS)
        ) {
          const response = await next();
          response.headers.set('X-Robots-Tag', 'noindex, nofollow');
          return response;
        }
      }
    }
  }

  return new Response('Требуется авторизация', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Admin Area", charset="UTF-8"',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
});
