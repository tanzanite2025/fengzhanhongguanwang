import { getCompanyProductDatabase, listPublishedCompanyProducts, normalizeCompanyProductLocale } from '../../utils/company-website-product-database';

export default defineEventHandler((event) => {
  const query = getQuery(event);
  const locale = normalizeCompanyProductLocale(query.locale);
  const categorySlug = typeof query.category === 'string' ? query.category : undefined;
  const database = getCompanyProductDatabase(event);
  setHeader(event, 'Cache-Control', 'public, max-age=60');

  return {
    locale,
    products: listPublishedCompanyProducts(database, locale, { categorySlug }),
  };
});
