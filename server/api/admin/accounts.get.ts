import { listCompanyWebsiteAdminAccounts } from '../../utils/company-website-admin-account-database';
import { requireCompanyWebsiteAdminSession } from '../../utils/company-website-admin-session';
import { getCompanyProductDatabase } from '../../utils/company-website-product-database';

export default defineEventHandler((event) => {
  const session = requireCompanyWebsiteAdminSession(event);
  const database = getCompanyProductDatabase(event);

  return {
    currentAccount: {
      id: session.id,
      username: session.username,
      role: session.role,
    },
    accounts: session.role === 'owner' ? listCompanyWebsiteAdminAccounts(database) : [],
  };
});
