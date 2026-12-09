import { getCompanyProductDatabase, getCompanyWebsiteSiteSettings } from '../../utils/company-website-product-database';

export default defineEventHandler((event) => {
  const database = getCompanyProductDatabase(event);
  return {
    settings: getCompanyWebsiteSiteSettings(database),
  };
});
