import type { CompanyProductLocale, CompanyWebsiteInquiryStatus } from '~/types/company-product-catalog';
import { normalizeCompanyProductLocale } from './company-website-product-database';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sanitizeText(raw: unknown, maxLength: number): string {
  return String(raw ?? '')
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, maxLength);
}

export interface ValidatedPublicInquiryInput {
  name: string;
  company: string;
  email: string;
  phone: string;
  country: string;
  productInterest: string;
  message: string;
  locale: CompanyProductLocale;
  sourcePage: string;
}

/**
 * Validate and normalize a public customer inquiry form submission, rejecting bot honeypots.
 */
export function validateCompanyWebsitePublicInquiryInput(rawBody: unknown): ValidatedPublicInquiryInput {
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid inquiry request body.' });
  }

  const record = rawBody as Record<string, unknown>;

  // Hidden honeypot field should remain empty for human visitors.
  if (typeof record.websiteTrap === 'string' && record.websiteTrap.trim().length > 0) {
    throw createError({ statusCode: 400, statusMessage: 'Automated submission rejected.' });
  }

  const locale = normalizeCompanyProductLocale(record.locale);
  const name = sanitizeText(record.name, 80);
  const company = sanitizeText(record.company, 120);
  const email = sanitizeText(record.email, 160);
  const phone = sanitizeText(record.phone, 80);
  const country = sanitizeText(record.country, 80);
  const productInterest = sanitizeText(record.productInterest, 160);
  const message = sanitizeText(record.message, 2000);
  const rawSourcePage = sanitizeText(record.sourcePage, 240);
  const sourcePage = rawSourcePage.startsWith('/') ? rawSourcePage : '';

  if (!name) {
    throw createError({
      statusCode: 400,
      statusMessage: locale === 'en' ? 'Please enter your name.' : '请填写您的姓名或称呼。',
    });
  }

  if (!email && !phone) {
    throw createError({
      statusCode: 400,
      statusMessage: locale === 'en'
        ? 'Please provide at least an email address or a phone / WeChat / WhatsApp contact.'
        : '请至少填写邮箱或联系电话 / 微信号，方便我们与您对接。',
    });
  }

  if (email && !EMAIL_PATTERN.test(email)) {
    throw createError({
      statusCode: 400,
      statusMessage: locale === 'en' ? 'Please enter a valid email address.' : '请输入有效的邮箱地址。',
    });
  }

  if (!message || message.length < 3) {
    throw createError({
      statusCode: 400,
      statusMessage: locale === 'en'
        ? 'Please enter a brief description of your inquiry.'
        : '请简要填写您的产品或定制需求。',
    });
  }

  return {
    name,
    company,
    email,
    phone,
    country,
    productInterest,
    message,
    locale,
    sourcePage,
  };
}

export function validateCompanyWebsiteAdminInquiryStatus(raw: unknown): CompanyWebsiteInquiryStatus {
  if (raw === 'new' || raw === 'contacted' || raw === 'archived') {
    return raw;
  }
  throw createError({ statusCode: 400, statusMessage: 'Invalid inquiry status.' });
}
