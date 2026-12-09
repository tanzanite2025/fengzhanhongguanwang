import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { access, readdir, rm, stat } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCompanyWebsiteDataBackup } from './backup-company-website-data.mjs';

const applicationEntryPoint = fileURLToPath(new URL('../.output/server/index.mjs', import.meta.url));
const requireRuntimeDependency = createRequire(applicationEntryPoint);
const BetterSqliteDatabase = requireRuntimeDependency('better-sqlite3');
const databasePath = resolve(process.env.NUXT_PRODUCT_DATABASE_PATH || '/data/company-website-products.sqlite');
const uploadDirectory = resolve(process.env.NUXT_PRODUCT_UPLOAD_DIRECTORY || '/data/company-product-images');
const dataDirectory = resolve(dirname(databasePath));
const backupDirectory = resolve(process.env.WEBSITE_BACKUP_DIRECTORY || '/backups');
const uploadedCompanyProductImagePattern = /^\/uploads\/([0-9a-f-]{36}\.(?:jpg|png|webp))$/i;

async function assertWebsiteContainerIsStopped() {
  try {
    await fetch('http://company-website:3000/api/health', {
      signal: AbortSignal.timeout(2000),
    });
  } catch {
    return;
  }
  throw new Error('Stop the website container before restoring product data');
}

function getValidatedArchivePath(archiveName) {
  if (basename(archiveName) !== archiveName || !archiveName.endsWith('.tar.gz')) {
    throw new Error('Pass the name of a .tar.gz backup in the configured backup volume');
  }
  const archivePath = resolve(backupDirectory, archiveName);
  if (dirname(archivePath) !== backupDirectory) {
    throw new Error('The backup archive must be inside the configured backup directory');
  }
  return archivePath;
}

function validateCompanyWebsiteDataArchive(archivePath) {
  const archiveEntries = execFileSync('tar', ['-tzf', archivePath], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  }).split(/\r?\n/).filter(Boolean);
  const detailedArchiveEntries = execFileSync('tar', ['-tvzf', archivePath], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  }).split(/\r?\n/).filter(Boolean);
  const safeDatabaseFiles = new Set([
    'company-website-products.sqlite',
    'company-website-products.sqlite-shm',
    'company-website-products.sqlite-wal',
  ]);
  let containsDatabase = false;
  let containsImageDirectory = false;

  for (const archiveEntry of archiveEntries) {
    const normalizedEntry = archiveEntry.replace(/^(?:\.\/)+/, '').replace(/\/$/, '');
    const pathParts = normalizedEntry.split(/[\\/]/);
    if (pathParts.some((pathPart) => pathPart === '..')
      || normalizedEntry.startsWith('/')
      || (!safeDatabaseFiles.has(normalizedEntry)
        && normalizedEntry !== 'company-product-images'
        && !normalizedEntry.startsWith('company-product-images/'))) {
      throw new Error('Backup archive contains an unexpected path: ' + archiveEntry);
    }
    if (normalizedEntry === 'company-website-products.sqlite') containsDatabase = true;
    if (normalizedEntry === 'company-product-images') containsImageDirectory = true;
  }

  if (detailedArchiveEntries.some((entry) => !['-', 'd'].includes(entry[0]))) {
    throw new Error('Backup archive must not contain symbolic links or special files');
  }
  if (!containsDatabase || !containsImageDirectory) {
    throw new Error('Backup archive must contain the product database and image directory');
  }
}

async function emptyCompanyWebsiteDataDirectory() {
  if (dataDirectory !== '/data') {
    throw new Error('Restore is only supported for the mounted /data directory');
  }
  const entries = await readdir(dataDirectory);
  for (const entry of entries) {
    await rm(join(dataDirectory, entry), { recursive: true, force: true });
  }
}

function extractCompanyWebsiteDataArchive(archivePath) {
  execFileSync('tar', ['-xzf', archivePath, '-C', dataDirectory], { stdio: 'inherit' });
}

async function validateRestoredCompanyProductDatabase() {
  const database = new BetterSqliteDatabase(databasePath, { readonly: true, fileMustExist: true });
  try {
    const integrityResult = database.pragma('integrity_check', { simple: true });
    const schemaVersion = Number(database.pragma('user_version', { simple: true }));
    if (integrityResult !== 'ok' || schemaVersion > 6) {
      throw new Error('Restored product database failed its integrity or version check');
    }

    const referencedImageUrls = [];
    const categoryImages = database.prepare(
      'SELECT cover_image FROM product_categories WHERE cover_image <> ?',
    ).all('');
    const products = database.prepare('SELECT images_json FROM products').all();

    for (const category of categoryImages) referencedImageUrls.push(category.cover_image);
    for (const product of products) {
      const productImages = JSON.parse(product.images_json);
      for (const image of productImages) {
        if (image && typeof image.url === 'string') referencedImageUrls.push(image.url);
      }
    }
    const settingsTableExists = database.prepare(
      "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'company_site_settings'",
    ).get();
    if (settingsTableExists) {
      const settingsRow = database.prepare(
        "SELECT value_json FROM company_site_settings WHERE key = 'contact_channels'",
      ).get();
      if (settingsRow) {
        const parsed = JSON.parse(settingsRow.value_json);
        if (parsed && typeof parsed.wechatQrImage === 'string' && parsed.wechatQrImage) {
          referencedImageUrls.push(parsed.wechatQrImage);
        }
      }
    }

    for (const imageUrl of referencedImageUrls) {
      const uploadedImage = uploadedCompanyProductImagePattern.exec(imageUrl);
      if (uploadedImage) {
        const imageDetails = await stat(join(uploadDirectory, uploadedImage[1])).catch(() => undefined);
        if (!imageDetails?.isFile()) {
          throw new Error('Restored product data references a missing uploaded image');
        }
      }
    }
  } finally {
    database.close();
  }
}

async function restoreCompanyWebsiteDataArchive(archiveName) {
  if (process.argv[3] !== '--confirm') {
    throw new Error('Pass --confirm to replace the current product database and uploaded images');
  }
  await assertWebsiteContainerIsStopped();

  const archivePath = getValidatedArchivePath(archiveName);
  await access(archivePath);
  validateCompanyWebsiteDataArchive(archivePath);

  let productDatabaseExists = true;
  try {
    await access(databasePath);
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
      productDatabaseExists = false;
    } else {
      throw error;
    }
  }
  const preRestoreBackupPath = productDatabaseExists
    ? join(backupDirectory, await createCompanyWebsiteDataBackup('fengzhanhong-pre-restore'))
    : undefined;

  try {
    await emptyCompanyWebsiteDataDirectory();
    extractCompanyWebsiteDataArchive(archivePath);
    await validateRestoredCompanyProductDatabase();
  } catch (restoreError) {
    if (!preRestoreBackupPath) {
      await emptyCompanyWebsiteDataDirectory();
      throw restoreError;
    }

    try {
      await emptyCompanyWebsiteDataDirectory();
      extractCompanyWebsiteDataArchive(preRestoreBackupPath);
      await validateRestoredCompanyProductDatabase();
    } catch (rollbackError) {
      throw new Error(
        'Restore failed and automatic rollback also failed: '
          + String(rollbackError)
          + '. Keep the pre-restore archive at '
          + preRestoreBackupPath,
        { cause: restoreError },
      );
    }
    throw new Error('Restore failed; the pre-restore data has been recovered', { cause: restoreError });
  }

  process.stdout.write(
    'Restored product data from '
      + archiveName
      + '. Start company-website and company-website-backup to resume the services.\n',
  );
}

const archiveName = process.argv[2];
if (!archiveName) {
  process.stderr.write('Pass a backup archive name and --confirm.\n');
  process.exitCode = 2;
} else {
  await restoreCompanyWebsiteDataArchive(archiveName);
}
