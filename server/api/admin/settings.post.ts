import { requireCompanyWebsiteAdminSession, validateCompanyWebsiteAdminMutationOrigin } from '../../utils/company-website-admin-session';
import {
  getCompanyProductDatabase,
  saveCompanyWebsiteSiteSettings,
} from '../../utils/company-website-product-database';
import { removeExpiredUnreferencedCompanyProductImages } from '../../utils/company-website-product-image-storage';
import { validateCompanyWebsiteSiteSettingsInput } from '../../utils/company-website-site-settings-validation';

export default defineEventHandler(async (event) => {
  validateCompanyWebsiteAdminMutationOrigin(event);
  requireCompanyWebsiteAdminSession(event);
  const body = await readBody<Record<string, unknown>>(event);
  const values = validateCompanyWebsiteSiteSettingsInput(body?.settings ?? body);
  const database = getCompanyProductDatabase(event);
  const saved = saveCompanyWebsiteSiteSettings(database, values);

  const uploadDirectory = String(useRuntimeConfig(event).productUploadDirectory || '.data/company-product-images');
  await removeExpiredUnreferencedCompanyProductImages(database, uploadDirectory);

  return { settings: saved };
});
