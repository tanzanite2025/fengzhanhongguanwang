import {
  companyWebsitePublicMainPages,
  getCompanyWebsitePublicPagePath,
  getCompanyWebsitePublicPolicyPath,
  getCompanyWebsitePublicProductPath,
} from '#shared/company-website-public-route-paths';
import {
  getCompanyProductDatabase,
  listPublishedCompanyProductCategories,
  listPublishedCompanyProducts,
  listPublishedCompanyWebsitePolicies,
} from '../utils/company-website-product-database';

function escapeCompanyWebsiteSitemapValue(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export default defineEventHandler((event) => {
  const runtimeConfig = useRuntimeConfig(event);
  const baseUrl = String(
    runtimeConfig.public.siteOrigin
      || runtimeConfig.adminTrustedOrigin
      || getRequestURL(event).origin,
  ).replace(/\/$/, '');
  const database = getCompanyProductDatabase(event);
  const categories = listPublishedCompanyProductCategories(database, 'zh-CN');
  const products = listPublishedCompanyProducts(database, 'zh-CN');
  const policies = listPublishedCompanyWebsitePolicies(database, 'zh-CN');

  const urlEntries: string[] = [];
  const addLocalizedUrl = (chinesePath: string, englishPath: string, priority: string): void => {
    const chineseUrl = escapeCompanyWebsiteSitemapValue(`${baseUrl}${chinesePath}`);
    const englishUrl = escapeCompanyWebsiteSitemapValue(`${baseUrl}${englishPath}`);
    urlEntries.push(`
  <url>
    <loc>${chineseUrl}</loc>
    <xhtml:link rel="alternate" hreflang="zh-CN" href="${chineseUrl}" />
    <xhtml:link rel="alternate" hreflang="en" href="${englishUrl}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${chineseUrl}" />
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
  </url>
  <url>
    <loc>${englishUrl}</loc>
    <xhtml:link rel="alternate" hreflang="zh-CN" href="${chineseUrl}" />
    <xhtml:link rel="alternate" hreflang="en" href="${englishUrl}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${chineseUrl}" />
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
  </url>`);
  };

  for (const page of companyWebsitePublicMainPages) {
    addLocalizedUrl(
      getCompanyWebsitePublicPagePath('zh-CN', page),
      getCompanyWebsitePublicPagePath('en', page),
      page === 'home' ? '1.0' : page === 'products' ? '0.8' : '0.7',
    );
  }

  for (const category of categories) {
    addLocalizedUrl(
      getCompanyWebsitePublicProductPath('zh-CN', category.slug),
      getCompanyWebsitePublicProductPath('en', category.slug),
      '0.7',
    );
  }

  for (const product of products) {
    addLocalizedUrl(
      getCompanyWebsitePublicProductPath('zh-CN', product.categorySlug, product.slug),
      getCompanyWebsitePublicProductPath('en', product.categorySlug, product.slug),
      product.featured ? '0.8' : '0.6',
    );
  }

  addLocalizedUrl(
    getCompanyWebsitePublicPolicyPath('zh-CN'),
    getCompanyWebsitePublicPolicyPath('en'),
    '0.5',
  );

  for (const policy of policies) {
    addLocalizedUrl(
      getCompanyWebsitePublicPolicyPath('zh-CN', policy.slug),
      getCompanyWebsitePublicPolicyPath('en', policy.slug),
      '0.5',
    );
  }

  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8');
  setHeader(event, 'Cache-Control', 'public, max-age=300');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urlEntries.join('')}
</urlset>`;
});
