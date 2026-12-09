import { requireCompanyWebsiteAdminSession } from '../../../utils/company-website-admin-session';
import { getCompanyProductDatabase, listAdminCompanyWebsiteDocuments } from '../../../utils/company-website-product-database';

export default defineEventHandler((event) => {
  requireCompanyWebsiteAdminSession(event);
  const database = getCompanyProductDatabase(event);
  return {
    documents: listAdminCompanyWebsiteDocuments(database),
  };
});
