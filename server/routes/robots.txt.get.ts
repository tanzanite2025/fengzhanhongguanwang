export default defineEventHandler((event) => {
  const runtimeConfig = useRuntimeConfig(event);
  const baseUrl = String(
    runtimeConfig.public.siteOrigin
      || runtimeConfig.adminTrustedOrigin
      || getRequestURL(event).origin,
  ).replace(/\/$/, '');

  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8');
  setHeader(event, 'Cache-Control', 'public, max-age=300');
  return `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /uploads/documents/\nSitemap: ${baseUrl}/sitemap.xml\n`;
});
