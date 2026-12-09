import {
  getCompanyProductDatabase,
  listPublishedCompanyWebsiteDocuments,
  normalizeCompanyProductLocale,
} from '../../utils/company-website-product-database';
import {
  assertCompanyWebsiteAllowedUserAgent,
  enforceCompanyWebsiteRateLimits,
} from '../../utils/company-website-rate-limit';

const publicDocumentsRateLimitRules = [
  { id: 'public-documents-1m', maxRequests: 90, windowMs: 60 * 1000 },
];

export default defineEventHandler((event) => {
  assertCompanyWebsiteAllowedUserAgent(event);
  enforceCompanyWebsiteRateLimits(event, publicDocumentsRateLimitRules);

  const query = getQuery(event);
  const locale = normalizeCompanyProductLocale(query.locale);
  const database = getCompanyProductDatabase(event);

  setHeader(event, 'Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
  setHeader(event, 'X-Robots-Tag', 'noindex');

  return {
    locale,
    documents: listPublishedCompanyWebsiteDocuments(database, locale),
  };
});
