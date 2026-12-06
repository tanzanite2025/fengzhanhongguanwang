import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';

const websiteDataVolumeName = 'fengzhanhong-company-website-data';
const websiteBackupImageName = 'fujian-fengzhanhong-company-website:local';
const temporaryVolumeSuffix = randomUUID().replaceAll('-', '').slice(0, 12);
const temporarySeedDataVolumeName = 'fengzhanhong-backup-seed-' + temporaryVolumeSuffix;
const temporaryBackupArchiveVolumeName = 'fengzhanhong-backup-archive-' + temporaryVolumeSuffix;
const temporaryRestoredDataVolumeName = 'fengzhanhong-backup-restored-' + temporaryVolumeSuffix;
const temporaryProductId = randomUUID();
const temporaryProductSlug = 'backup-restore-check-' + temporaryProductId.replaceAll('-', '').slice(0, 12);
const temporaryProductImageName = randomUUID() + '.webp';
const temporaryProductImageUrl = '/uploads/' + temporaryProductImageName;
const temporaryBackupContainerVolumeNames = [
  temporarySeedDataVolumeName,
  temporaryBackupArchiveVolumeName,
  temporaryRestoredDataVolumeName,
];
let createdTemporaryBackupVolumeNames = [];

function runDockerBackupVerificationCommand(argumentsList, allowFailure = false) {
  try {
    return execFileSync('docker', argumentsList, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch (error) {
    if (allowFailure) return String(error.stderr || error.message || '');
    throw error;
  }
}

function createTemporaryVolume(volumeName) {
  runDockerBackupVerificationCommand(['volume', 'create', volumeName]);
  createdTemporaryBackupVolumeNames.push(volumeName);
}

function runNodeCommandWithTemporaryProductDataVolume(volumeName, javascriptCode) {
  return runDockerBackupVerificationCommand([
    'run',
    '--rm',
    '--network',
    'none',
    '--volume',
    volumeName + ':/data',
    '--workdir',
    '/app',
    '--entrypoint',
    'node',
    websiteBackupImageName,
    '-e',
    javascriptCode,
  ]);
}

test('product data backup archives restore uploaded images and database records', {
  timeout: 120000,
}, async (testContext) => {
  let websiteDataVolumeExists = false;
  try {
    runDockerBackupVerificationCommand(['volume', 'inspect', websiteDataVolumeName]);
    websiteDataVolumeExists = true;
  } catch {
    websiteDataVolumeExists = false;
  }
  assert.ok(
    websiteDataVolumeExists,
    'Start the company website Docker deployment before running npm test',
  );

  try {
    runDockerBackupVerificationCommand(['image', 'inspect', websiteBackupImageName]);
  } catch {
    assert.fail('Build the company website Docker image before running npm test');
  }

  testContext.after(() => {
    for (const volumeName of createdTemporaryBackupVolumeNames.reverse()) {
      runDockerBackupVerificationCommand(['volume', 'rm', volumeName], true);
    }
    createdTemporaryBackupVolumeNames = [];
  });

  for (const temporaryVolumeName of temporaryBackupContainerVolumeNames) {
    createTemporaryVolume(temporaryVolumeName);
  }

  const createTemporaryProductImageAndDatabaseRecord = [
    '(async()=>{',
    'const fs=require("node:fs");',
    'const r=require("node:module").createRequire("/app/.output/server/index.mjs");',
    'const Database=r("better-sqlite3");',
    'const source=new Database("/source/company-website-products.sqlite",{readonly:true,fileMustExist:true});',
    'await source.backup("/data/company-website-products.sqlite");',
    'source.close();',
    'fs.mkdirSync("/data/company-product-images",{recursive:true});',
    'fs.copyFileSync("/app/.output/public/images/carbon-road-wheelset-production-example.webp","/data/company-product-images/'
      + temporaryProductImageName
      + '");',
    'const database=new Database("/data/company-website-products.sqlite");',
    'const category=database.prepare("SELECT id FROM product_categories WHERE slug=?").get("road");',
    'if(!category)throw new Error("The existing product catalog has no road category");',
    'const timestamp=new Date().toISOString();',
    'database.prepare("INSERT INTO products(id,category_id,slug,model_number,name_zh,name_en,summary_zh,summary_en,images_json,sort_order,featured,status,meta_title_zh,meta_title_en,meta_description_zh,meta_description_en,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run('
      + JSON.stringify(temporaryProductId)
      + ',category.id,'
      + JSON.stringify(temporaryProductSlug)
      + ',"BACKUP-RESTORE-CHECK","备份恢复验证产品","Backup Restore Verification Product","验证产品记录和上传图片一起备份","Verify product records and uploaded images are backed up together",'
      + JSON.stringify(JSON.stringify([{
        url: temporaryProductImageUrl,
        altZh: '备份恢复测试图片',
        altEn: 'Backup and restore verification image',
      }]))
      + ',99999,0,"published","","","","",timestamp,timestamp);',
    'database.close();',
    '})().catch(error=>{console.error(error);process.exitCode=1});',
  ].join('');

  runDockerBackupVerificationCommand([
    'run',
    '--rm',
    '--network',
    'none',
    '--volume',
    websiteDataVolumeName + ':/source',
    '--volume',
    temporarySeedDataVolumeName + ':/data',
    '--workdir',
    '/app',
    '--entrypoint',
    'node',
    websiteBackupImageName,
    '-e',
    createTemporaryProductImageAndDatabaseRecord,
  ]);

  const backupOutput = runDockerBackupVerificationCommand([
    'run',
    '--rm',
    '--network',
    'none',
    '--volume',
    temporarySeedDataVolumeName + ':/data',
    '--volume',
    temporaryBackupArchiveVolumeName + ':/backups',
    '--workdir',
    '/app',
    '--entrypoint',
    'node',
    websiteBackupImageName,
    'scripts/backup-company-website-data.mjs',
    '--once',
    'fengzhanhong-company-website-data-' + temporaryVolumeSuffix,
  ]);
  const backupArchiveName = backupOutput.match(/fengzhanhong-company-website-data-[a-z0-9TZ.-]+\.tar\.gz/i)?.[0];
  assert.ok(backupArchiveName, 'The backup command did not report its archive file name');
  assert.ok(
    backupArchiveName.startsWith('fengzhanhong-company-website-data-' + temporaryVolumeSuffix + '-'),
    'The requested backup filename prefix must be preserved',
  );

  const backupArchiveListing = runDockerBackupVerificationCommand([
    'run',
    '--rm',
    '--network',
    'none',
    '--volume',
    temporaryBackupArchiveVolumeName + ':/backups',
    '--entrypoint',
    'tar',
    websiteBackupImageName,
    '-tzf',
    '/backups/' + backupArchiveName,
  ]);
  assert.ok(
    backupArchiveListing.includes('company-website-products.sqlite'),
    'The backup archive must contain the SQLite product database',
  );
  assert.ok(
    backupArchiveListing.includes('company-product-images/' + temporaryProductImageName),
    'The backup archive must contain every uploaded product image it references',
  );

  const restoreOutput = runDockerBackupVerificationCommand([
    'run',
    '--rm',
    '--network',
    'none',
    '--volume',
    temporaryRestoredDataVolumeName + ':/data',
    '--volume',
    temporaryBackupArchiveVolumeName + ':/backups',
    '--workdir',
    '/app',
    '--entrypoint',
    'node',
    websiteBackupImageName,
    'scripts/restore-company-website-data.mjs',
    backupArchiveName,
    '--confirm',
  ]);
  assert.ok(
    restoreOutput.includes('Restored product data'),
    'The product data archive should restore successfully',
  );

  const restoredProduct = JSON.parse(runNodeCommandWithTemporaryProductDataVolume(
    temporaryRestoredDataVolumeName,
    'const fs=require("node:fs");'
      + 'const load=require("node:module").createRequire("/app/.output/server/index.mjs");'
      + 'const Database=load("better-sqlite3");'
      + 'const database=new Database("/data/company-website-products.sqlite",{readonly:true,fileMustExist:true});'
      + 'const product=database.prepare("SELECT slug FROM products WHERE id=?").get('
      + JSON.stringify(temporaryProductId)
      + ');'
      + 'console.log(JSON.stringify({product,imageExists:fs.existsSync("/data/company-product-images/'
      + temporaryProductImageName
      + '"),integrity:database.pragma("integrity_check",{simple:true})}));'
      + 'database.close();',
  ));

  assert.equal(restoredProduct.product?.slug, temporaryProductSlug);
  assert.equal(restoredProduct.imageExists, true);
  assert.equal(restoredProduct.integrity, 'ok');
});
