import type { CompanyWebsiteAdminDocument } from '~/types/company-product-catalog';

const safeCompanyDocumentSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const safeCompanyUploadedDocumentPattern = /^\/uploads\/documents\/[0-9a-f-]{36}\.pdf$/i;

function invalidCompanyDocumentInput(message: string): Error {
  return createError({ statusCode: 400, statusMessage: message });
}

function normalizeDocumentText(value: unknown, label: string, maximumLength = 2000): string {
  if (typeof value !== 'string') {
    throw invalidCompanyDocumentInput(`${label} must be text`);
  }
  const normalized = value.trim();
  if (normalized.length > maximumLength) {
    throw invalidCompanyDocumentInput(`${label} is too long`);
  }
  return normalized;
}

function requireDocumentText(value: unknown, label: string, maximumLength = 200): string {
  const normalized = normalizeDocumentText(value, label, maximumLength);
  if (!normalized) {
    throw invalidCompanyDocumentInput(`${label} is required`);
  }
  return normalized;
}

function normalizeDocumentSlug(value: unknown): string {
  const slug = requireDocumentText(value, 'Document URL name', 100);
  if (!safeCompanyDocumentSlugPattern.test(slug)) {
    throw invalidCompanyDocumentInput('Document URL name must contain lowercase English letters, numbers, and hyphens');
  }
  return slug;
}

function normalizeDocumentStatus(value: unknown): 'draft' | 'published' | 'archived' {
  if (value === 'draft' || value === 'published' || value === 'archived') return value;
  throw invalidCompanyDocumentInput('Choose draft, published, or archived status');
}

function normalizeDocumentSortOrder(value: unknown): number {
  const sortOrder = Number(value ?? 0);
  if (!Number.isSafeInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000) {
    throw invalidCompanyDocumentInput('Sort order must be a whole number between 0 and 100000');
  }
  return sortOrder;
}

function normalizeDocumentFileSize(value: unknown): number {
  const size = Number(value ?? 0);
  if (!Number.isSafeInteger(size) || size < 0 || size > 100 * 1024 * 1024) {
    throw invalidCompanyDocumentInput('Document file size is invalid');
  }
  return size;
}

function normalizeDocumentFileUrl(value: unknown): string {
  if (value === undefined || value === null || value === '') return '';
  const url = normalizeDocumentText(value, 'PDF file URL', 512);
  if (!safeCompanyUploadedDocumentPattern.test(url)) {
    throw invalidCompanyDocumentInput('Upload a valid PDF document file');
  }
  return url;
}

export function validateCompanyWebsiteDocumentInput(
  value: unknown,
): Omit<CompanyWebsiteAdminDocument, 'id' | 'updatedAt'> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw invalidCompanyDocumentInput('Document details are required');
  }

  const doc = value as Record<string, unknown>;
  const fileUrl = normalizeDocumentFileUrl(doc.fileUrl ?? '');
  const status = normalizeDocumentStatus(doc.status);

  if (status === 'published' && !fileUrl) {
    throw invalidCompanyDocumentInput('请先上传 PDF 文件后再发布资料');
  }

  return {
    slug: normalizeDocumentSlug(doc.slug),
    titleZh: requireDocumentText(doc.titleZh, '中文资料名称'),
    titleEn: requireDocumentText(doc.titleEn, '英文资料名称'),
    descriptionZh: normalizeDocumentText(doc.descriptionZh ?? '', '中文资料简介'),
    descriptionEn: normalizeDocumentText(doc.descriptionEn ?? '', '英文资料简介'),
    categoryLabelZh: normalizeDocumentText(doc.categoryLabelZh ?? '', '中文资料分类标签', 100),
    categoryLabelEn: normalizeDocumentText(doc.categoryLabelEn ?? '', '英文资料分类标签', 100),
    version: normalizeDocumentText(doc.version ?? '', '资料版本', 64),
    fileUrl,
    fileName: normalizeDocumentText(doc.fileName ?? '', '原始文件名', 240),
    fileSize: normalizeDocumentFileSize(doc.fileSize),
    sortOrder: normalizeDocumentSortOrder(doc.sortOrder),
    status,
  };
}
