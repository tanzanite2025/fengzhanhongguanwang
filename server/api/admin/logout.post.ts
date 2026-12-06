import { validateCompanyWebsiteAdminMutationOrigin, clearCompanyWebsiteAdminSession } from '../../utils/company-website-admin-session';

export default defineEventHandler((event) => {
  validateCompanyWebsiteAdminMutationOrigin(event);
  clearCompanyWebsiteAdminSession(event);
  return { authenticated: false };
});
