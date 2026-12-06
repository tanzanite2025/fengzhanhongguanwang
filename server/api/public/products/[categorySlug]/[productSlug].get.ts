import { getCompanyProductDatabase, getPublishedCompanyProductDetail, normalizeCompanyProductLocale } from '../../../../utils/company-website-product-database';

export default defineEventHandler((event) => {
  const categorySlug = getRouterParam(event, 'categorySlug') || '';
  const productSlug = getRouterParam(event, 'productSlug') || '';
  const locale = normalizeCompanyProductLocale(getQuery(event).locale);
  const product = getPublishedCompanyProductDetail(
    getCompanyProductDatabase(event),
    locale,
    categorySlug,
    productSlug,
  );

  if (!product) {
    throw createError({ statusCode: 404, statusMessage: 'Product not found' });
  }

  setHeader(event, 'Cache-Control', 'public, max-age=60');
  return product;
});
