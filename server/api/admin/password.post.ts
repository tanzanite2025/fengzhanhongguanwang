import { getCompanyWebsiteAdminAccountById, updateCompanyWebsiteAdminAccount } from '../../utils/company-website-admin-account-database';
import { hashCompanyWebsiteAdminPassword, validateCompanyWebsiteAdminPassword, verifyCompanyWebsiteAdminPassword } from '../../utils/company-website-admin-password';
import {
  clearCompanyWebsiteAdminSession,
  requireCompanyWebsiteAdminSession,
  validateCompanyWebsiteAdminMutationOrigin,
} from '../../utils/company-website-admin-session';
import { getCompanyProductDatabase } from '../../utils/company-website-product-database';

export default defineEventHandler(async (event) => {
  validateCompanyWebsiteAdminMutationOrigin(event);
  const session = requireCompanyWebsiteAdminSession(event);
  const body = await readBody<Record<string, unknown>>(event);
  if (typeof body?.currentPassword !== 'string' || typeof body.newPassword !== 'string') {
    throw createError({ statusCode: 400, statusMessage: '请输入当前密码和新密码' });
  }

  const database = getCompanyProductDatabase(event);
  const account = getCompanyWebsiteAdminAccountById(database, session.id);
  if (!account || account.status !== 'active') {
    throw createError({ statusCode: 401, statusMessage: '后台账号已停用，请重新登录' });
  }

  if (!await verifyCompanyWebsiteAdminPassword(body.currentPassword, account.passwordHash)) {
    throw createError({ statusCode: 401, statusMessage: '当前密码不正确' });
  }

  const passwordHash = await hashCompanyWebsiteAdminPassword(
    validateCompanyWebsiteAdminPassword(body.newPassword),
  );
  updateCompanyWebsiteAdminAccount(database, session.id, { passwordHash });
  clearCompanyWebsiteAdminSession(event);
  return { authenticated: false, passwordChanged: true };
});
