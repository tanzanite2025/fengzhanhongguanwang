import type { Dirent } from 'node:fs';
import { readdir, stat, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import type Database from 'better-sqlite3';

const unusedCompanyProductImagePattern = /^[0-9a-f-]{36}\.(?:jpg|png|webp)$/i;
const unusedCompanyProductImageRetentionMilliseconds = 24 * 60 * 60 * 1000;

function getStoredCompanyProductImageUrls(imagesJson: string): string[] {
  try {
    const images = JSON.parse(imagesJson) as unknown;
    if (!Array.isArray(images)) return [];
    return images.flatMap((image) =>
      image && typeof image === 'object' && 'url' in image && typeof image.url === 'string'
        ? [image.url]
        : [],
    );
  } catch {
    return [];
  }
}

export async function removeExpiredUnreferencedCompanyProductImages(
  database: Database.Database,
  uploadDirectory: string,
): Promise<void> {
  let imageFiles: Dirent[];
  try {
    imageFiles = await readdir(uploadDirectory, { withFileTypes: true });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') return;
    throw error;
  }

  const referencedImageUrls = new Set<string>();
  const categoryImages = database.prepare(
    'SELECT cover_image FROM product_categories WHERE cover_image <> ?',
  ).all('') as Array<{ cover_image: string }>;
  const productImages = database.prepare('SELECT images_json FROM products').all() as Array<{ images_json: string }>;

  for (const category of categoryImages) referencedImageUrls.add(category.cover_image);
  for (const product of productImages) {
    for (const imageUrl of getStoredCompanyProductImageUrls(product.images_json)) {
      referencedImageUrls.add(imageUrl);
    }
  }
  const siteSettingsRow = database.prepare(
    "SELECT value_json FROM company_site_settings WHERE key = 'contact_channels'",
  ).get() as { value_json: string } | undefined;
  if (siteSettingsRow) {
    try {
      const parsed = JSON.parse(siteSettingsRow.value_json) as { wechatQrImage?: unknown };
      if (typeof parsed.wechatQrImage === 'string' && parsed.wechatQrImage) {
        referencedImageUrls.add(parsed.wechatQrImage);
      }
    } catch {
      // Ignore malformed JSON during cleanup scan
    }
  }

  const expirationTime = Date.now() - unusedCompanyProductImageRetentionMilliseconds;
  for (const imageFile of imageFiles) {
    if (!imageFile.isFile() || !unusedCompanyProductImagePattern.test(imageFile.name)) continue;

    const imageUrl = '/uploads/' + imageFile.name;
    if (referencedImageUrls.has(imageUrl)) continue;

    const imagePath = join(uploadDirectory, imageFile.name);
    const imageDetails = await stat(imagePath).catch(() => undefined);
    if (!imageDetails || imageDetails.mtimeMs > expirationTime) continue;
    await unlink(imagePath).catch((error: unknown) => {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') return;
      throw error;
    });
  }
}
