export type CompanyWebsitePublicLocale = 'zh-CN' | 'en';

export const companyWebsitePublicMainPages = [
  'home', 'company', 'products', 'downloads', 'manufacturing', 'customization', 'contact',
] as const;

export type CompanyWebsitePublicMainPage = typeof companyWebsitePublicMainPages[number];
export type CompanyWebsitePublicInformationPage = Exclude<CompanyWebsitePublicMainPage, 'home' | 'products' | 'downloads'>;

export function getCompanyWebsitePublicPagePath(
  locale: CompanyWebsitePublicLocale,
  page: CompanyWebsitePublicMainPage,
): string {
  const localePrefix = locale === 'en' ? '/en' : '';
  return page === 'home' ? `${localePrefix}/` : `${localePrefix}/${page}/`;
}

export function getCompanyWebsitePublicProductPath(
  locale: CompanyWebsitePublicLocale,
  categorySlug?: string,
  productSlug?: string,
): string {
  const catalogPath = getCompanyWebsitePublicPagePath(locale, 'products');
  if (!categorySlug) return catalogPath;
  const categoryPath = `${catalogPath}${encodeURIComponent(categorySlug)}/`;
  return productSlug ? `${categoryPath}${encodeURIComponent(productSlug)}/` : categoryPath;
}
