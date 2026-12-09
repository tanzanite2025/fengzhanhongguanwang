import type { H3Event } from 'h3';

export interface CompanyWebsiteRateLimitRule {
  /** Unique rule identifier used to isolate bucket counters per endpoint group. */
  id: string;
  /** Maximum number of allowed requests inside the sliding window. */
  maxRequests: number;
  /** Sliding window duration in milliseconds. */
  windowMs: number;
}

interface RateLimitBucket {
  timestamps: number[];
  expiresAt: number;
}

const MAX_TRACKED_KEYS = 10_000;
const CLEANUP_INTERVAL_WRITES = 200;
const SUSPICIOUS_SCANNER_USER_AGENT_PATTERN =
  /(sqlmap|nikto|gobuster|zgrab|masscan|nuclei|wpscan|dirbuster|acunetix|nessus|openvas)/i;

const rateLimitBuckets = new Map<string, RateLimitBucket>();
const activeConcurrentStreams = new Map<string, number>();
let writesSinceCleanup = 0;

function normalizeIpAddress(rawValue: string): string {
  const trimmed = rawValue.trim();
  if (!trimmed) return '';
  // Strip IPv6-mapped IPv4 prefix so ::ffff:127.0.0.1 aligns with 127.0.0.1.
  if (trimmed.startsWith('::ffff:')) return trimmed.slice(7);
  return trimmed;
}

function parseFirstForwardedIp(headerValue: string | undefined): string {
  if (!headerValue) return '';
  const firstSegment = headerValue.split(',')[0];
  return firstSegment ? normalizeIpAddress(firstSegment) : '';
}

function isInProcessNitroFetch(event: H3Event, socketAddress: string): boolean {
  if (socketAddress) return false;
  const hasForwardingHeaders = Boolean(
    getRequestHeader(event, 'x-forwarded-for')
    || getRequestHeader(event, 'x-real-ip')
    || getRequestHeader(event, 'cf-connecting-ip'),
  );
  return !hasForwardingHeaders;
}

function pruneExpiredBuckets(now: number): void {
  for (const [key, bucket] of rateLimitBuckets.entries()) {
    if (now > bucket.expiresAt) {
      rateLimitBuckets.delete(key);
    }
  }
}

function ensureBucketCapacity(): void {
  while (rateLimitBuckets.size >= MAX_TRACKED_KEYS) {
    const oldestKey = rateLimitBuckets.keys().next().value;
    if (oldestKey === undefined) break;
    rateLimitBuckets.delete(oldestKey);
  }
}

/**
 * Resolve the client IP address for rate-limiting, honoring proxy headers only when trustProxy is enabled.
 */
export function resolveCompanyWebsiteClientIp(event: H3Event): string {
  const rawSocketAddress = getRequestIP(event, { xForwardedFor: false })
    || event.node.req.socket?.remoteAddress
    || '';
  const socketAddress = normalizeIpAddress(rawSocketAddress);

  if (isInProcessNitroFetch(event, socketAddress)) {
    return 'internal-ssr';
  }

  const trustProxy = Boolean(useRuntimeConfig(event).trustProxy);
  if (trustProxy) {
    const cloudflareIp = normalizeIpAddress(getRequestHeader(event, 'cf-connecting-ip') || '');
    if (cloudflareIp) return cloudflareIp;

    const realIp = normalizeIpAddress(getRequestHeader(event, 'x-real-ip') || '');
    if (realIp) return realIp;

    const forwardedIp = parseFirstForwardedIp(getRequestHeader(event, 'x-forwarded-for'));
    if (forwardedIp) return forwardedIp;
  }

  return socketAddress || 'unknown';
}

/**
 * Reject requests that carry an empty User-Agent or obvious automated vulnerability scanner signatures.
 */
export function assertCompanyWebsiteAllowedUserAgent(event: H3Event): void {
  const clientIp = resolveCompanyWebsiteClientIp(event);
  if (clientIp === 'internal-ssr') return;

  const userAgent = (getRequestHeader(event, 'user-agent') || '').trim();
  if (!userAgent || SUSPICIOUS_SCANNER_USER_AGENT_PATTERN.test(userAgent)) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Automated scraping or scanning client is not permitted.',
    });
  }
}

/**
 * Enforce one or more sliding-window IP rate limits on a public endpoint or file download route.
 */
export function enforceCompanyWebsiteRateLimits(
  event: H3Event,
  rules: CompanyWebsiteRateLimitRule[],
): void {
  if (!rules.length) return;

  const clientIp = resolveCompanyWebsiteClientIp(event);
  if (clientIp === 'internal-ssr') return;

  const now = Date.now();
  writesSinceCleanup += 1;
  if (writesSinceCleanup >= CLEANUP_INTERVAL_WRITES) {
    writesSinceCleanup = 0;
    pruneExpiredBuckets(now);
  }

  const preparedUpdates: Array<{
    key: string;
    rule: CompanyWebsiteRateLimitRule;
    activeTimestamps: number[];
  }> = [];

  for (const rule of rules) {
    const key = `${rule.id}:${clientIp}`;
    const existing = rateLimitBuckets.get(key);
    const windowStart = now - rule.windowMs;
    const activeTimestamps = existing
      ? existing.timestamps.filter((timestamp) => timestamp > windowStart)
      : [];

    if (activeTimestamps.length >= rule.maxRequests) {
      const oldestTimestamp = activeTimestamps[0] ?? now;
      const retryAfterSeconds = Math.max(1, Math.ceil((oldestTimestamp + rule.windowMs - now) / 1000));
      setHeader(event, 'Retry-After', retryAfterSeconds);
      setHeader(event, 'X-RateLimit-Limit', String(rule.maxRequests));
      setHeader(event, 'X-RateLimit-Remaining', '0');
      setHeader(event, 'X-RateLimit-Reset', String(Math.ceil((oldestTimestamp + rule.windowMs) / 1000)));
      throw createError({
        statusCode: 429,
        statusMessage: 'Too many requests. Please wait before downloading again.',
      });
    }

    preparedUpdates.push({ key, rule, activeTimestamps });
  }

  // Commit increments only after every rule passes so blocked requests do not double-penalize long windows.
  let strictestRemaining = Number.POSITIVE_INFINITY;
  let strictestRule: CompanyWebsiteRateLimitRule | undefined;

  for (const item of preparedUpdates) {
    item.activeTimestamps.push(now);
    rateLimitBuckets.delete(item.key);
    ensureBucketCapacity();
    rateLimitBuckets.set(item.key, {
      timestamps: item.activeTimestamps,
      expiresAt: now + item.rule.windowMs,
    });

    const remaining = Math.max(0, item.rule.maxRequests - item.activeTimestamps.length);
    if (remaining < strictestRemaining) {
      strictestRemaining = remaining;
      strictestRule = item.rule;
    }
  }

  if (strictestRule) {
    setHeader(event, 'X-RateLimit-Limit', String(strictestRule.maxRequests));
    setHeader(event, 'X-RateLimit-Remaining', String(strictestRemaining));
  }
}

/**
 * Limit simultaneous active download streams per client IP and return an idempotent release callback.
 */
export function acquireCompanyWebsiteConcurrentSlot(
  event: H3Event,
  scope: string,
  maxConcurrent: number,
): () => void {
  const clientIp = resolveCompanyWebsiteClientIp(event);
  if (clientIp === 'internal-ssr') {
    return () => {};
  }

  const key = `${scope}:${clientIp}`;
  const currentCount = activeConcurrentStreams.get(key) ?? 0;
  if (currentCount >= maxConcurrent) {
    setHeader(event, 'Retry-After', 5);
    throw createError({
      statusCode: 429,
      statusMessage: 'Too many concurrent downloads from your network. Please finish current downloads first.',
    });
  }

  activeConcurrentStreams.set(key, currentCount + 1);
  let released = false;

  return () => {
    if (released) return;
    released = true;
    const active = activeConcurrentStreams.get(key) ?? 0;
    if (active <= 1) {
      activeConcurrentStreams.delete(key);
    } else {
      activeConcurrentStreams.set(key, active - 1);
    }
  };
}
