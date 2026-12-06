import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { H3Event } from 'h3';
import { getCompanyProductDatabase } from './company-website-product-database';
import {
  getCompanyWebsiteAdminAccountById,
  type CompanyWebsiteAdminAuthenticatedAccount,
} from './company-website-admin-account-database';

const companyWebsiteAdminCookieName = 'fengzhanhong_admin_session';
const companyWebsiteAdminSessionDurationSeconds = 8 * 60 * 60;

interface CompanyWebsiteAdminSessionPayload {
  accountId: string;
  sessionVersion: number;
  expiresAt: number;
}

export interface CompanyWebsiteAdminSession {
  id: string;
  username: string;
  role: 'owner' | 'admin';
  sessionVersion: number;
  expiresAt: number;
}

function hashSecretForComparison(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

function signCompanyWebsiteAdminSessionPayload(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function validateCompanyWebsiteAdminMutationOrigin(event: H3Event): void {
  const origin = getRequestHeader(event, 'origin');
  if (!origin) {
    throw createError({ statusCode: 403, statusMessage: 'A trusted browser origin is required' });
  }

  const configuredOrigin = String(useRuntimeConfig(event).adminTrustedOrigin || '').trim();
  const requestOrigin = getRequestURL(event).origin;
  const allowedOrigin = process.env.NODE_ENV === 'production' && configuredOrigin
    ? new URL(configuredOrigin).origin
    : requestOrigin;
  if (new URL(origin).origin !== allowedOrigin) {
    throw createError({ statusCode: 403, statusMessage: 'Request origin is not allowed' });
  }
}

export function issueCompanyWebsiteAdminSession(
  event: H3Event,
  account: Pick<CompanyWebsiteAdminAuthenticatedAccount, 'id' | 'sessionVersion'>,
): void {
  const runtimeConfig = useRuntimeConfig(event);
  const sessionSecret = String(runtimeConfig.adminSessionSecret || '');
  if (sessionSecret.length < 32) {
    throw createError({ statusCode: 503, statusMessage: 'Admin session secret must contain at least 32 characters' });
  }

  const expiresAt = Math.floor(Date.now() / 1000) + companyWebsiteAdminSessionDurationSeconds;
  const payload: CompanyWebsiteAdminSessionPayload = {
    accountId: account.id,
    sessionVersion: account.sessionVersion,
    expiresAt,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sessionCookie = `${encodedPayload}.${signCompanyWebsiteAdminSessionPayload(encodedPayload, sessionSecret)}`;

  setCookie(event, companyWebsiteAdminCookieName, sessionCookie, {
    httpOnly: true,
    secure: getRequestURL(event).protocol === 'https:'
      || (process.env.NODE_ENV === 'production'
        && String(runtimeConfig.adminTrustedOrigin || '').startsWith('https://')),
    sameSite: 'strict',
    path: '/api/admin',
    maxAge: companyWebsiteAdminSessionDurationSeconds,
  });
}

export function clearCompanyWebsiteAdminSession(event: H3Event): void {
  const runtimeConfig = useRuntimeConfig(event);
  setCookie(event, companyWebsiteAdminCookieName, '', {
    httpOnly: true,
    secure: getRequestURL(event).protocol === 'https:'
      || (process.env.NODE_ENV === 'production'
        && String(runtimeConfig.adminTrustedOrigin || '').startsWith('https://')),
    sameSite: 'strict',
    path: '/api/admin',
    maxAge: 0,
  });
}

export function getCompanyWebsiteAdminSession(event: H3Event): CompanyWebsiteAdminSession | undefined {
  const runtimeConfig = useRuntimeConfig(event);
  const sessionSecret = String(runtimeConfig.adminSessionSecret || '');
  const sessionCookie = getCookie(event, companyWebsiteAdminCookieName);
  if (!sessionCookie || sessionSecret.length < 32) return undefined;

  const separatorIndex = sessionCookie.lastIndexOf('.');
  if (separatorIndex <= 0) return undefined;
  const encodedPayload = sessionCookie.slice(0, separatorIndex);
  const providedSignature = sessionCookie.slice(separatorIndex + 1);
  const expectedSignature = signCompanyWebsiteAdminSessionPayload(encodedPayload, sessionSecret);
  const providedSignatureHash = hashSecretForComparison(providedSignature);
  const expectedSignatureHash = hashSecretForComparison(expectedSignature);
  if (!timingSafeEqual(providedSignatureHash, expectedSignatureHash)) return undefined;

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as CompanyWebsiteAdminSessionPayload;
    if (!payload.accountId || payload.expiresAt <= Math.floor(Date.now() / 1000)) return undefined;

    const account = getCompanyWebsiteAdminAccountById(
      getCompanyProductDatabase(event),
      payload.accountId,
    );
    if (!account
      || account.status !== 'active'
      || account.sessionVersion !== payload.sessionVersion) {
      return undefined;
    }

    return {
      id: account.id,
      username: account.username,
      role: account.role,
      sessionVersion: account.sessionVersion,
      expiresAt: payload.expiresAt,
    };
  } catch {
    return undefined;
  }
}

export function requireCompanyWebsiteAdminSession(event: H3Event): CompanyWebsiteAdminSession {
  const session = getCompanyWebsiteAdminSession(event);
  if (!session) {
    throw createError({ statusCode: 401, statusMessage: 'Please sign in to manage website products' });
  }
  return session;
}
