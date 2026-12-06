import { getCompanyWebsiteAdminSession } from '../../utils/company-website-admin-session';
import { countCompanyWebsiteAdminAccounts } from '../../utils/company-website-admin-account-database';
import { getCompanyProductDatabase } from '../../utils/company-website-product-database';

export default defineEventHandler((event) => {
  const runtimeConfig = useRuntimeConfig(event);
  const session = getCompanyWebsiteAdminSession(event);
  const database = getCompanyProductDatabase(event);
  return {
    authenticated: Boolean(session),
    id: session?.id || '',
    username: session?.username || '',
    role: session?.role || '',
    configured: countCompanyWebsiteAdminAccounts(database) > 0
      && String(runtimeConfig.adminSessionSecret || '').length >= 32,
  };
});
