import { createReadStream } from 'node:fs';
import { access, stat } from 'node:fs/promises';
import { join } from 'node:path';

const storedCompanyProductImagePattern = /^[0-9a-f-]{36}\.(?:jpg|png|webp)$/i;
const storedCompanyProductImageContentTypes: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export default defineEventHandler(async (event) => {
  const imageFileName = getRouterParam(event, 'imageFileName') || '';
  if (!storedCompanyProductImagePattern.test(imageFileName)) {
    throw createError({ statusCode: 404, statusMessage: 'Product image not found' });
  }

  const uploadDirectory = String(useRuntimeConfig(event).productUploadDirectory || '.data/company-product-images');
  const imagePath = join(uploadDirectory, imageFileName);
  try {
    await access(imagePath);
  } catch {
    throw createError({ statusCode: 404, statusMessage: 'Product image not found' });
  }

  const extension = imageFileName.split('.').pop() || '';
  setHeader(event, 'Content-Type', storedCompanyProductImageContentTypes[extension]);
  setHeader(event, 'Content-Length', (await stat(imagePath)).size);
  setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable');
  setHeader(event, 'X-Content-Type-Options', 'nosniff');
  return sendStream(event, createReadStream(imagePath));
});
