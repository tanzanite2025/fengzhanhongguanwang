import { requireCompanyWebsiteAdminSession } from '../../../utils/company-website-admin-session';
import {
  getCompanyProductDatabase,
  listAdminCompanyWebsitePolicies,
} from '../../../utils/company-website-product-database';

export default defineEventHandler((event) => {
  requireCompanyWebsiteAdminSession(event);
  const database = getCompanyProductDatabase(event);

  return {
    policies: listAdminCompanyWebsitePolicies(database),
  };
});
