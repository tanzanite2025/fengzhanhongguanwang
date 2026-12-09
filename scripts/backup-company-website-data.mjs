import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { access, chmod, cp, mkdir, mkdtemp, readdir, rename, rm, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const applicationEntryPoint = fileURLToPath(new URL('../.output/server/index.mjs', import.meta.url));
const requireRuntimeDependency = createRequire(applicationEntryPoint);
const BetterSqliteDatabase = requireRuntimeDependency('better-sqlite3');
const databasePath = process.env.NUXT_PRODUCT_DATABASE_PATH || '/data/company-website-products.sqlite';
const uploadDirectory = process.env.NUXT_PRODUCT_UPLOAD_DIRECTORY || '/data/company-product-images';
const backupDirectory = process.env.WEBSITE_BACKUP_DIRECTORY || '/backups';
const backupIntervalHours = Number(process.env.WEBSITE_BACKUP_INTERVAL_HOURS || 24);
const backupRetentionDays = Number(process.env.WEBSITE_BACKUP_RETENTION_DAYS || 14);
const backupRetryIntervalMilliseconds = 5 * 60 * 1000;
const uploadedCompanyProductImagePattern = /^\/uploads\/([0-9a-f-]{36}\.(?:jpg|png|webp))$/i;

function createBackupTimestamp() {
  return new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-');
}

function validateCompanyWebsiteBackupSettings() {
  if (!Number.isFinite(backupIntervalHours) || backupIntervalHours < 1) {
    throw new Error('WEBSITE_BACKUP_INTERVAL_HOURS must be at least 1');
  }
  if (!Number.isFinite(backupRetentionDays) || backupRetentionDays < 1) {
    throw new Error('WEBSITE_BACKUP_RETENTION_DAYS must be at least 1');
  }
}

function runTarArchiveCreation(stagingDirectory, archivePath) {
  return new Promise((resolveCreation, rejectCreation) => {
    const archiveProcess = spawn('tar', [
      '-czf',
      archivePath,
      '-C',
      stagingDirectory,
      'company-website-products.sqlite',
      'company-product-images',
    ], { stdio: 'inherit' });

    archiveProcess.once('error', rejectCreation);
    archiveProcess.once('exit', (exitCode, signal) => {
      if (exitCode === 0) {
        resolveCreation();
      } else {
        rejectCreation(new Error('Could not create the product data archive: ' + (signal || exitCode)));
      }
    });
  });
}

async function ensureCompanyProductDatabaseExists() {
  try {
    await access(databasePath);
  } catch (error) {
    if (!error || typeof error !== 'object' || !('code' in error) || error.code !== 'ENOENT') {
      throw error;
    }

    const response = await fetch('http://company-website:3000/api/public/product-catalog', {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      throw new Error('The company website could not initialize its product database');
    }
    await response.body?.cancel();
  }
}

async function removeExpiredWebsiteDataArchives() {
  const retentionDeadline = Date.now() - backupRetentionDays * 24 * 60 * 60 * 1000;
  const backupFiles = await readdir(backupDirectory, { withFileTypes: true });

  for (const backupFile of backupFiles) {
    if (!backupFile.isFile()
      || !/^fengzhanhong-(?:company-website-data|pre-restore)-.+\.tar\.gz$/.test(backupFile.name)) continue;

    const backupPath = join(backupDirectory, backupFile.name);
    const backupDetails = await stat(backupPath).catch(() => undefined);
    if (backupDetails && backupDetails.mtimeMs < retentionDeadline) {
      await rm(backupPath, { force: true });
    }
  }
}

async function verifyBackupImageReferences(stagingDirectory) {
  const snapshotDatabasePath = join(stagingDirectory, 'company-website-products.sqlite');
  const snapshotImageDirectory = join(stagingDirectory, 'company-product-images');
  const snapshotDatabase = new BetterSqliteDatabase(snapshotDatabasePath, { readonly: true });

  try {
    const referencedImageUrls = [];
    const categoryImages = snapshotDatabase.prepare(
      'SELECT cover_image FROM product_categories WHERE cover_image <> ?',
    ).all('');
    const products = snapshotDatabase.prepare('SELECT images_json FROM products').all();

    for (const category of categoryImages) referencedImageUrls.push(category.cover_image);
    for (const product of products) {
      for (const image of JSON.parse(product.images_json)) {
        if (image && typeof image.url === 'string') referencedImageUrls.push(image.url);
      }
    }
    const settingsTableExists = snapshotDatabase.prepare(
      "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'company_site_settings'",
    ).get();
    if (settingsTableExists) {
      const settingsRow = snapshotDatabase.prepare(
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
      if (!uploadedImage) continue;

      const snapshotPath = join(snapshotImageDirectory, uploadedImage[1]);
      const [snapshotDetails, sourceDetails] = await Promise.all([
        stat(snapshotPath).catch(() => undefined),
        stat(join(uploadDirectory, uploadedImage[1])).catch(() => undefined),
      ]);
      if (!snapshotDetails?.isFile() || (sourceDetails && snapshotDetails.size !== sourceDetails.size)) {
        const [sourceDirectoryEntries, snapshotDirectoryEntries] = await Promise.all([
          readdir(uploadDirectory).catch(() => []),
          readdir(snapshotImageDirectory).catch(() => []),
        ]);
        throw new Error(
          'Product image changed during backup: '
            + uploadedImage[1]
            + ' (source: '
            + String(sourceDetails?.size)
            + ', snapshot: '
            + String(snapshotDetails?.size)
            + ', source files: '
            + sourceDirectoryEntries.join(',')
            + ', snapshot files: '
            + snapshotDirectoryEntries.join(',')
            + ')',
        );
      }
    }
  } finally {
    snapshotDatabase.close();
  }
}

export async function createCompanyWebsiteDataBackup(
  backupNamePrefix = 'fengzhanhong-company-website-data',
) {
  validateCompanyWebsiteBackupSettings();
  if (!/^[a-z0-9-]+$/i.test(backupNamePrefix)) {
    throw new Error('Backup file prefix contains invalid characters');
  }

  await ensureCompanyProductDatabaseExists();
  await mkdir(backupDirectory, { recursive: true });
  const timestamp = createBackupTimestamp();
  const archiveName = backupNamePrefix + '-' + timestamp + '.tar.gz';
  const stagingDirectory = await mkdtemp(join(backupDirectory, '.company-website-staging-'));
  const temporaryArchivePath = join(backupDirectory, '.' + archiveName + '.partial');
  const finalArchivePath = join(backupDirectory, archiveName);
  let database;

  try {
    const stagingImageDirectory = join(stagingDirectory, 'company-product-images');
    try {
      await cp(uploadDirectory, stagingImageDirectory, { recursive: true, force: true });
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
        await mkdir(stagingImageDirectory);
      } else {
        throw error;
      }
    }

    database = new BetterSqliteDatabase(databasePath, { readonly: true, fileMustExist: true });
    await database.backup(join(stagingDirectory, 'company-website-products.sqlite'));
    database.close();
    database = undefined;
    await verifyBackupImageReferences(stagingDirectory);

    await runTarArchiveCreation(stagingDirectory, temporaryArchivePath);
    const archiveDetails = await stat(temporaryArchivePath);
    if (archiveDetails.size === 0) throw new Error('The product data archive is empty');
    await rename(temporaryArchivePath, finalArchivePath);
    await chmod(finalArchivePath, 0o600);
    await removeExpiredWebsiteDataArchives();
    return archiveName;
  } finally {
    database?.close();
    await rm(temporaryArchivePath, { force: true });
    await rm(stagingDirectory, { recursive: true, force: true });
  }
}

async function runScheduledWebsiteDataBackups() {
  validateCompanyWebsiteBackupSettings();

  while (true) {
    let waitMilliseconds = backupIntervalHours * 60 * 60 * 1000;
    try {
      const archiveName = await createCompanyWebsiteDataBackup();
      process.stdout.write('Created product data backup: ' + archiveName + '\n');
    } catch (error) {
      process.stderr.write('Product data backup failed: ' + String(error) + '\n');
      waitMilliseconds = Math.min(waitMilliseconds, backupRetryIntervalMilliseconds);
    }
    await sleep(waitMilliseconds);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--once') {
    const archiveName = await createCompanyWebsiteDataBackup(
      process.argv[3] || 'fengzhanhong-company-website-data',
    );
    process.stdout.write(archiveName + '\n');
  } else if (process.argv[2] === '--schedule') {
    await runScheduledWebsiteDataBackups();
  } else {
    process.stderr.write('Use --once or --schedule.\n');
    process.exitCode = 2;
  }
}
