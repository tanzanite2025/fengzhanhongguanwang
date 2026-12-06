import {
  findCompanyWebsiteAdminAccountByUsername,
  updateCompanyWebsiteAdminLoginTimestamp,
} from '../../utils/company-website-admin-account-database';
import { companyWebsiteAdminDummyPasswordHash, verifyCompanyWebsiteAdminPassword } from '../../utils/company-website-admin-password';
import { issueCompanyWebsiteAdminSession } from '../../utils/company-website-admin-session';
import { getCompanyProductDatabase } from '../../utils/company-website-product-database';

const companyWebsiteAdminLoginAttemptsByAddress = new Map<string, { count: number; resetsAt: number }>();

export default defineEventHandler(async (event) => {
  validateCompanyWebsiteAdminMutationOrigin(event);
  const requestAddress = getRequestIP(event, { xForwardedFor: false }) || 'unknown';
  const now = Date.now();
  const attempts = companyWebsiteAdminLoginAttemptsByAddress.get(requestAddress);

  if (attempts && attempts.resetsAt > now && attempts.count >= 8) {
    throw createError({ statusCode: 429, statusMessage: 'Too many sign-in attempts. Try again in a few minutes.' });
  }

  const body = await readBody<Record<string, unknown>>(event);
  if (typeof body?.username !== 'string' || typeof body?.password !== 'string') {
    throw createError({ statusCode: 400, statusMessage: 'Enter an administrator username and password' });
  }

  const database = getCompanyProductDatabase(event);
  const account = findCompanyWebsiteAdminAccountByUsername(database, body.username);
  const passwordMatches = await verifyCompanyWebsiteAdminPassword(
    body.password,
    account?.passwordHash || companyWebsiteAdminDummyPasswordHash,
  );

  if (!account || account.status !== 'active' || !passwordMatches) {
    const previousAttempts = attempts && attempts.resetsAt > now ? attempts.count : 0;
    companyWebsiteAdminLoginAttemptsByAddress.set(requestAddress, {
      count: previousAttempts + 1,
      resetsAt: now + 5 * 60 * 1000,
    });
    throw createError({ statusCode: 401, statusMessage: 'The username or password is incorrect' });
  }

  companyWebsiteAdminLoginAttemptsByAddress.delete(requestAddress);
  updateCompanyWebsiteAdminLoginTimestamp(database, account.id);
  issueCompanyWebsiteAdminSession(event, account);
  return { authenticated: true, id: account.id, username: account.username, role: account.role };
});
