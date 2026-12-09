import { readdir, stat, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import type Database from 'better-sqlite3';

const storedDocumentFilePattern = /^[0-9a-f-]{36}\.pdf$/i;
const unusedDocumentRetentionMilliseconds = 24 * 60 * 60 * 1000;

export async function removeExpiredUnreferencedCompanyWebsiteDocuments(
  database: Database.Database,
  uploadDirectory: string,
): Promise<void> {
  const documentDirectory = join(uploadDirectory, 'documents');
  let entries;
  try {
    entries = await readdir(documentDirectory, { withFileTypes: true });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') return;
    throw error;
  }

  const referencedUrls = new Set<string>();
  const rows = database.prepare('SELECT file_url FROM company_documents WHERE file_url <> ?').all('') as Array<{
    file_url: string;
  }>;
  for (const row of rows) {
    referencedUrls.add(row.file_url);
  }

  const expirationTime = Date.now() - unusedDocumentRetentionMilliseconds;
  for (const entry of entries) {
    if (!entry.isFile() || !storedDocumentFilePattern.test(entry.name)) continue;
    const url = `/uploads/documents/${entry.name}`;
    if (referencedUrls.has(url)) continue;

    const filePath = join(documentDirectory, entry.name);
    const details = await stat(filePath).catch(() => undefined);
    if (!details || details.mtimeMs > expirationTime) continue;

    await unlink(filePath).catch((error: unknown) => {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') return;
      throw error;
    });
  }
}
