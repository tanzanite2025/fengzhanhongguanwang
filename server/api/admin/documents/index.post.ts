import { requireCompanyWebsiteAdminSession, validateCompanyWebsiteAdminMutationOrigin } from '../../../utils/company-website-admin-session';
import { removeExpiredUnreferencedCompanyWebsiteDocuments } from '../../../utils/company-website-document-storage';
import { validateCompanyWebsiteDocumentInput } from '../../../utils/company-website-document-validation';
import {
  deleteAdminCompanyWebsiteDocument,
  getCompanyProductDatabase,
  listAdminCompanyWebsiteDocuments,
  saveAdminCompanyWebsiteDocument,
} from '../../../utils/company-website-product-database';

export default defineEventHandler(async (event) => {
  validateCompanyWebsiteAdminMutationOrigin(event);
  requireCompanyWebsiteAdminSession(event);
  const body = await readBody<Record<string, unknown>>(event);
  const operation = body?.operation;
  const id = typeof body?.id === 'string' ? body.id : '';
  const database = getCompanyProductDatabase(event);

  if (operation !== 'create' && operation !== 'update' && operation !== 'delete') {
    throw createError({ statusCode: 400, statusMessage: 'Choose a valid document operation' });
  }

  try {
    if (operation === 'delete') {
      if (!id) throw createError({ statusCode: 400, statusMessage: 'A document ID is required' });
      deleteAdminCompanyWebsiteDocument(database, id);
    } else {
      const values = validateCompanyWebsiteDocumentInput(body.values);
      if (operation === 'update') {
        const existing = database.prepare('SELECT slug, status FROM company_documents WHERE id = ?').get(id) as
          { slug: string; status: string } | undefined;
        if (!existing) {
          throw createError({ statusCode: 404, statusMessage: 'Document not found' });
        }
        if (existing.status !== 'draft' && existing.slug !== values.slug) {
          throw createError({ statusCode: 409, statusMessage: 'Change a document URL name while its status is draft' });
        }
      }
      saveAdminCompanyWebsiteDocument(database, values, operation === 'update' ? id : undefined);
    }
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error;
    const message = error instanceof Error ? error.message : '';
    if (message.includes('UNIQUE constraint failed')) {
      throw createError({ statusCode: 409, statusMessage: 'That document URL name is already in use' });
    }
    throw createError({ statusCode: 500, statusMessage: 'Could not save document information' });
  }

  const uploadDirectory = String(useRuntimeConfig(event).productUploadDirectory || '.data/company-product-images');
  await removeExpiredUnreferencedCompanyWebsiteDocuments(database, uploadDirectory);

  return {
    documents: listAdminCompanyWebsiteDocuments(database),
  };
});
