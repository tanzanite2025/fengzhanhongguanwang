import { requireCompanyWebsiteAdminSession, validateCompanyWebsiteAdminMutationOrigin } from '../../utils/company-website-admin-session';
import { validateCompanyWebsiteAdminInquiryStatus } from '../../utils/company-website-inquiry-validation';
import {
  deleteAdminCompanyWebsiteInquiry,
  getCompanyProductDatabase,
  listAdminCompanyWebsiteInquiries,
  updateAdminCompanyWebsiteInquiry,
} from '../../utils/company-website-product-database';

export default defineEventHandler(async (event) => {
  validateCompanyWebsiteAdminMutationOrigin(event);
  requireCompanyWebsiteAdminSession(event);

  const body = await readBody<Record<string, unknown>>(event);
  const id = typeof body?.id === 'string' ? body.id.trim() : '';
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Inquiry id is required.' });
  }

  const database = getCompanyProductDatabase(event);
  if (body?.operation === 'delete') {
    deleteAdminCompanyWebsiteInquiry(database, id);
  } else if (body?.operation === 'update') {
    const status = validateCompanyWebsiteAdminInquiryStatus(body.status);
    const adminNote = String(body.adminNote ?? '').replace(/\u0000/g, '').trim().slice(0, 1000);
    updateAdminCompanyWebsiteInquiry(database, id, { status, adminNote });
  } else {
    throw createError({ statusCode: 400, statusMessage: 'Unsupported inquiry operation.' });
  }

  return {
    inquiries: listAdminCompanyWebsiteInquiries(database),
  };
});
