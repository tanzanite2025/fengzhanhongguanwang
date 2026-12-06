import { getCompanyProductDatabase, listPublishedCompanyProductCategories, listPublishedCompanyProducts, normalizeCompanyProductLocale } from '../../utils/company-website-product-database';

export default defineEventHandler((event) => {
  const locale = normalizeCompanyProductLocale(getQuery(event).locale);
  const database = getCompanyProductDatabase(event);
  setHeader(event, 'Cache-Control', 'public, max-age=60');

  return {
    locale,
    categories: listPublishedCompanyProductCategories(database, locale),
    featuredProducts: listPublishedCompanyProducts(database, locale, { featuredOnly: true }),
  };
});
