import { requireCompanyWebsiteAdminSession } from '../../utils/company-website-admin-session';
import {
  getCompanyProductDatabase,
  listAdminCompanyWebsiteInquiries,
} from '../../utils/company-website-product-database';

export default defineEventHandler((event) => {
  requireCompanyWebsiteAdminSession(event);
  const database = getCompanyProductDatabase(event);
  return {
    inquiries: listAdminCompanyWebsiteInquiries(database),
  };
});
