import { createReadStream } from 'node:fs';
import { access, stat } from 'node:fs/promises';
import { join } from 'node:path';
import {
  getCompanyProductDatabase,
  isPublishedCompanyWebsiteDocumentFileUrl,
} from '../../../utils/company-website-product-database';
import {
  acquireCompanyWebsiteConcurrentSlot,
  assertCompanyWebsiteAllowedUserAgent,
  enforceCompanyWebsiteRateLimits,
} from '../../../utils/company-website-rate-limit';

const storedDocumentFilePattern = /^[0-9a-f-]{36}\.pdf$/i;

const documentDownloadRateLimitRules = [
  { id: 'doc-download-1m', maxRequests: 20, windowMs: 60 * 1000 },
  { id: 'doc-download-1h', maxRequests: 80, windowMs: 60 * 60 * 1000 },
];

const MAX_CONCURRENT_DOCUMENT_STREAMS_PER_IP = 2;

function sanitizeDownloadFileName(rawName: unknown): string {
  const cleaned = String(rawName || 'fengzhanhong-brochure.pdf')
    .replace(/[\r\n"/\\<>:*?|]+/g, '-')
    .trim();
  if (!cleaned) return 'fengzhanhong-brochure.pdf';
  return cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned}.pdf`;
}

function parseSingleByteRange(
  rangeHeader: string,
  totalSize: number,
): { start: number; end: number } | 'unsatisfiable' | null {
  const normalized = rangeHeader.trim();
  if (!normalized.toLowerCase().startsWith('bytes=') || normalized.includes(',')) {
    return null;
  }

  const match = /^bytes=(\d*)-(\d*)$/i.exec(normalized);
  if (!match) return null;

  const startRaw = match[1] ?? '';
  const endRaw = match[2] ?? '';
  if (!startRaw && !endRaw) return 'unsatisfiable';
  if (totalSize <= 0) return 'unsatisfiable';

  if (!startRaw) {
    const suffixLength = Number(endRaw);
    if (!Number.isFinite(suffixLength) || suffixLength <= 0) {
      return 'unsatisfiable';
    }
    return {
      start: Math.max(0, totalSize - suffixLength),
      end: totalSize - 1,
    };
  }

  const start = Number(startRaw);
  const end = endRaw ? Math.min(totalSize - 1, Number(endRaw)) : totalSize - 1;
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalSize || end < start) {
    return 'unsatisfiable';
  }

  return { start, end };
}

export default defineEventHandler(async (event) => {
  if (event.method !== 'GET' && event.method !== 'HEAD') {
    throw createError({ statusCode: 405, statusMessage: 'Method Not Allowed' });
  }

  assertCompanyWebsiteAllowedUserAgent(event);
  enforceCompanyWebsiteRateLimits(event, documentDownloadRateLimitRules);

  const documentFileName = getRouterParam(event, 'documentFileName') || '';
  if (!storedDocumentFilePattern.test(documentFileName)) {
    throw createError({ statusCode: 404, statusMessage: 'Document not found' });
  }

  const database = getCompanyProductDatabase(event);
  const publicDocumentUrl = `/uploads/documents/${documentFileName}`;
  if (!isPublishedCompanyWebsiteDocumentFileUrl(database, publicDocumentUrl)) {
    throw createError({ statusCode: 404, statusMessage: 'Document not found' });
  }

  const uploadDirectory = String(useRuntimeConfig(event).productUploadDirectory || '.data/company-product-images');
  const filePath = join(uploadDirectory, 'documents', documentFileName);
  try {
    await access(filePath);
  } catch {
    throw createError({ statusCode: 404, statusMessage: 'Document not found' });
  }

  const fileStats = await stat(filePath);
  const query = getQuery(event);
  const forceDownload = query.download === '1' || query.download === 'true';
  const downloadFileName = sanitizeDownloadFileName(query.name);
  const etag = `"${fileStats.size.toString(16)}-${Math.trunc(fileStats.mtimeMs).toString(16)}"`;
  const lastModified = fileStats.mtime.toUTCString();

  setHeader(event, 'Content-Type', 'application/pdf');
  setHeader(event, 'Accept-Ranges', 'bytes');
  setHeader(event, 'ETag', etag);
  setHeader(event, 'Last-Modified', lastModified);
  setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable');
  setHeader(event, 'X-Content-Type-Options', 'nosniff');
  setHeader(event, 'X-Robots-Tag', 'noindex, noarchive');
  setHeader(
    event,
    'Content-Disposition',
    forceDownload
      ? `attachment; filename="brochure.pdf"; filename*=UTF-8''${encodeURIComponent(downloadFileName)}`
      : `inline; filename*=UTF-8''${encodeURIComponent(downloadFileName)}`,
  );

  const ifNoneMatch = getRequestHeader(event, 'if-none-match');
  if (ifNoneMatch && (ifNoneMatch.trim() === '*' || ifNoneMatch.split(',').some((tag) => tag.trim() === etag))) {
    setResponseStatus(event, 304);
    return '';
  }

  if (event.method === 'HEAD') {
    setHeader(event, 'Content-Length', fileStats.size);
    return '';
  }

  const rangeHeader = getRequestHeader(event, 'range');
  const parsedRange = rangeHeader ? parseSingleByteRange(rangeHeader, fileStats.size) : null;
  if (parsedRange === 'unsatisfiable') {
    setHeader(event, 'Content-Range', `bytes */${fileStats.size}`);
    throw createError({ statusCode: 416, statusMessage: 'Range Not Satisfiable' });
  }

  const releaseSlot = acquireCompanyWebsiteConcurrentSlot(
    event,
    'doc-stream',
    MAX_CONCURRENT_DOCUMENT_STREAMS_PER_IP,
  );

  try {
    if (parsedRange) {
      setResponseStatus(event, 206);
      setHeader(event, 'Content-Range', `bytes ${parsedRange.start}-${parsedRange.end}/${fileStats.size}`);
      setHeader(event, 'Content-Length', parsedRange.end - parsedRange.start + 1);
    } else {
      setHeader(event, 'Content-Length', fileStats.size);
    }

    const stream = createReadStream(
      filePath,
      parsedRange ? { start: parsedRange.start, end: parsedRange.end } : undefined,
    );

    event.node.res.once('close', releaseSlot);
    event.node.res.once('finish', releaseSlot);
    stream.once('close', releaseSlot);
    stream.once('error', releaseSlot);

    return sendStream(event, stream);
  } catch (error) {
    releaseSlot();
    throw error;
  }
});
