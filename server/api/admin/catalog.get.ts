import { listAdminCompanyProductCatalog, getCompanyProductDatabase } from '../../utils/company-website-product-database';
import { requireCompanyWebsiteAdminSession } from '../../utils/company-website-admin-session';

export default defineEventHandler((event) => {
  requireCompanyWebsiteAdminSession(event);
  return listAdminCompanyProductCatalog(getCompanyProductDatabase(event));
});
