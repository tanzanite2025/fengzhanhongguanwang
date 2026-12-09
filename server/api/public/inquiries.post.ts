import { validateCompanyWebsitePublicInquiryInput } from '../../utils/company-website-inquiry-validation';
import {
  createCompanyWebsiteInquiry,
  getCompanyProductDatabase,
} from '../../utils/company-website-product-database';
import {
  assertCompanyWebsiteAllowedUserAgent,
  enforceCompanyWebsiteRateLimits,
  resolveCompanyWebsiteClientIp,
} from '../../utils/company-website-rate-limit';

const publicInquiryRateLimitRules = [
  { id: 'public-inquiry-1m', maxRequests: 5, windowMs: 60 * 1000 },
  { id: 'public-inquiry-1h', maxRequests: 15, windowMs: 60 * 60 * 1000 },
];

export default defineEventHandler(async (event) => {
  assertCompanyWebsiteAllowedUserAgent(event);
  enforceCompanyWebsiteRateLimits(event, publicInquiryRateLimitRules);

  const body = await readBody<unknown>(event);
  const validated = validateCompanyWebsitePublicInquiryInput(body);
  const clientIp = resolveCompanyWebsiteClientIp(event);
  const database = getCompanyProductDatabase(event);

  const saved = createCompanyWebsiteInquiry(database, {
    ...validated,
    clientIp,
  });

  return {
    submitted: true,
    id: saved.id,
    createdAt: saved.createdAt,
  };
});
