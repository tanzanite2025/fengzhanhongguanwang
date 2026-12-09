import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { requireCompanyWebsiteAdminSession, validateCompanyWebsiteAdminMutationOrigin } from '../../../utils/company-website-admin-session';

const companyDocumentMaximumBytes = 50 * 1024 * 1024;

function isValidPdfBuffer(data: Buffer): boolean {
  return data.length >= 5 && data.subarray(0, 5).toString('ascii') === '%PDF-';
}

export default defineEventHandler(async (event) => {
  validateCompanyWebsiteAdminMutationOrigin(event);
  requireCompanyWebsiteAdminSession(event);

  const contentLength = Number(getRequestHeader(event, 'content-length') || 0);
  if (contentLength > companyDocumentMaximumBytes + 512 * 1024) {
    throw createError({ statusCode: 413, statusMessage: 'PDF 文件大小不能超过 50 MB' });
  }

  const files = await readMultipartFormData(event);
  const uploadedFile = files?.find((file) => file.name === 'file');
  if (!uploadedFile?.data?.length) {
    throw createError({ statusCode: 400, statusMessage: '请选择要上传的 PDF 文件' });
  }
  if (uploadedFile.data.length > companyDocumentMaximumBytes) {
    throw createError({ statusCode: 413, statusMessage: 'PDF 文件大小不能超过 50 MB' });
  }
  if (!isValidPdfBuffer(uploadedFile.data)) {
    throw createError({ statusCode: 415, statusMessage: '仅支持有效的 PDF 格式文件' });
  }

  const uploadDirectory = String(useRuntimeConfig(event).productUploadDirectory || '.data/company-product-images');
  const documentDirectory = join(uploadDirectory, 'documents');
  await mkdir(documentDirectory, { recursive: true });

  const documentFileName = `${randomUUID()}.pdf`;
  await writeFile(join(documentDirectory, documentFileName), uploadedFile.data, { flag: 'wx', mode: 0o640 });

  return {
    url: `/uploads/documents/${documentFileName}`,
    fileName: uploadedFile.filename || documentFileName,
    fileSize: uploadedFile.data.length,
  };
});
