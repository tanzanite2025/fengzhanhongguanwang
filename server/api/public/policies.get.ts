import {
  getCompanyProductDatabase,
  listPublishedCompanyWebsitePolicies,
  normalizeCompanyProductLocale,
} from '../../utils/company-website-product-database';
import {
  assertCompanyWebsiteAllowedUserAgent,
  enforceCompanyWebsiteRateLimits,
} from '../../utils/company-website-rate-limit';

const publicPoliciesRateLimitRules = [
  { id: 'public-policies-1m', maxRequests: 120, windowMs: 60 * 1000 },
];

export default defineEventHandler((event) => {
  assertCompanyWebsiteAllowedUserAgent(event);
  enforceCompanyWebsiteRateLimits(event, publicPoliciesRateLimitRules);

  const query = getQuery(event);
  const locale = normalizeCompanyProductLocale(query.locale);
  const database = getCompanyProductDatabase(event);

  setHeader(event, 'Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
  setHeader(event, 'X-Robots-Tag', 'noindex');

  return {
    locale,
    policies: listPublishedCompanyWebsitePolicies(database, locale),
  };
});
