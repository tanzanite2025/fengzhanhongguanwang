const LOOPBACK_HOSTNAMES = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

/**
 * Apply baseline HTTP security headers across all application and API routes,
 * enforcing HSTS and upgrade-insecure-requests whenever served on a non-loopback HTTPS origin.
 */
export default defineEventHandler((event) => {
  setHeader(event, 'X-Content-Type-Options', 'nosniff');
  setHeader(event, 'Referrer-Policy', 'strict-origin-when-cross-origin');
  setHeader(event, 'X-Frame-Options', 'SAMEORIGIN');

  const requestUrl = getRequestURL(event);
  const hostname = requestUrl.hostname.toLowerCase();
  if (LOOPBACK_HOSTNAMES.has(hostname)) {
    return;
  }

  const runtimeConfig = useRuntimeConfig(event);
  const forwardedProto = (getRequestHeader(event, 'x-forwarded-proto') || '')
    .split(',')[0]
    ?.trim()
    .toLowerCase();
  const isHttpsRequest = requestUrl.protocol === 'https:'
    || (Boolean(runtimeConfig.trustProxy) && forwardedProto === 'https');
  const isProductionHttpsOrigin = process.env.NODE_ENV === 'production'
    && String(runtimeConfig.public.siteOrigin || '').startsWith('https://');

  if (isHttpsRequest || isProductionHttpsOrigin) {
    setHeader(event, 'Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    setHeader(event, 'Content-Security-Policy', 'upgrade-insecure-requests');
  }
});
