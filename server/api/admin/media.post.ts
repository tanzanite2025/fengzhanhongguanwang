import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { requireCompanyWebsiteAdminSession, validateCompanyWebsiteAdminMutationOrigin } from '../../utils/company-website-admin-session';

const companyProductImageMaximumBytes = 12 * 1024 * 1024;

function detectCompanyProductImageExtension(imageData: Buffer): 'jpg' | 'png' | 'webp' | undefined {
  if (imageData.length >= 3 && imageData[0] === 0xff && imageData[1] === 0xd8 && imageData[2] === 0xff) {
    return 'jpg';
  }
  if (imageData.length >= 8
    && imageData.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return 'png';
  }
  if (imageData.length >= 12
    && imageData.toString('ascii', 0, 4) === 'RIFF'
    && imageData.toString('ascii', 8, 12) === 'WEBP') {
    return 'webp';
  }
  return undefined;
}

export default defineEventHandler(async (event) => {
  validateCompanyWebsiteAdminMutationOrigin(event);
  requireCompanyWebsiteAdminSession(event);

  const contentLength = Number(getRequestHeader(event, 'content-length') || 0);
  if (contentLength > companyProductImageMaximumBytes + 256 * 1024) {
    throw createError({ statusCode: 413, statusMessage: 'Product images must be 12 MB or smaller' });
  }

  const files = await readMultipartFormData(event);
  const image = files?.find((file) => file.name === 'image');
  if (!image?.data?.length) {
    throw createError({ statusCode: 400, statusMessage: 'Choose a product image to upload' });
  }
  if (image.data.length > companyProductImageMaximumBytes) {
    throw createError({ statusCode: 413, statusMessage: 'Product images must be 12 MB or smaller' });
  }

  const extension = detectCompanyProductImageExtension(image.data);
  if (!extension) {
    throw createError({ statusCode: 415, statusMessage: 'Use a valid JPEG, PNG, or WebP image' });
  }

  const uploadDirectory = String(useRuntimeConfig(event).productUploadDirectory || '.data/company-product-images');
  await mkdir(uploadDirectory, { recursive: true });
  const imageFileName = `${randomUUID()}.${extension}`;
  await writeFile(join(uploadDirectory, imageFileName), image.data, { flag: 'wx', mode: 0o640 });

  return {
    url: `/uploads/${imageFileName}`,
    originalName: image.filename || imageFileName,
    contentType: extension === 'jpg' ? 'image/jpeg' : `image/${extension}`,
    size: image.data.length,
  };
});
