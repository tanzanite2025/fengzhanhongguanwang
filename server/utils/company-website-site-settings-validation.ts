import type { CompanyWebsiteSiteSettings } from '~/types/company-product-catalog';

const safeUploadedImagePattern = /^\/uploads\/[0-9a-f-]{36}\.(?:avif|jpg|png|webp)$/i;
const safeEmailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function invalidSiteSettingsInput(message: string): Error {
  return createError({ statusCode: 400, statusMessage: message });
}

function normalizeSettingText(value: unknown, label: string, maximumLength = 200): string {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') {
    throw invalidSiteSettingsInput(`${label}必须是文本`);
  }
  const normalized = value.trim();
  if (normalized.length > maximumLength) {
    throw invalidSiteSettingsInput(`${label}长度不能超过 ${maximumLength} 个字符`);
  }
  return normalized;
}

function normalizeSettingImageUrl(value: unknown): string {
  const url = normalizeSettingText(value, '微信二维码地址', 512);
  if (!url) return '';
  if (url.startsWith('/images/') || safeUploadedImagePattern.test(url)) return url;
  throw invalidSiteSettingsInput('请上传有效的微信二维码图片');
}

function normalizeSettingEmail(value: unknown): string {
  const email = normalizeSettingText(value, '联系邮箱', 160);
  if (!email) return '';
  if (!safeEmailPattern.test(email)) {
    throw invalidSiteSettingsInput('联系邮箱格式不正确');
  }
  return email;
}

function normalizeHttpUrl(value: unknown, label: string): string {
  const rawUrl = normalizeSettingText(value, label, 512);
  if (!rawUrl) return '';
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw invalidSiteSettingsInput(`${label}需填写完整的 http:// 或 https:// 网址`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw invalidSiteSettingsInput(`${label}仅支持 http 或 https 链接`);
  }
  return parsed.toString();
}

export function validateCompanyWebsiteSiteSettingsInput(
  value: unknown,
): Omit<CompanyWebsiteSiteSettings, 'updatedAt'> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw invalidSiteSettingsInput('站点联系配置数据无效');
  }

  const input = value as Record<string, unknown>;
  return {
    phone: normalizeSettingText(input.phone, '联系电话', 64),
    email: normalizeSettingEmail(input.email),
    wechatId: normalizeSettingText(input.wechatId, '微信号', 80),
    wechatQrImage: normalizeSettingImageUrl(input.wechatQrImage),
    whatsappUrl: normalizeHttpUrl(input.whatsappUrl, 'WhatsApp 链接'),
    facebookUrl: normalizeHttpUrl(input.facebookUrl, 'Facebook 主页链接'),
    instagramUrl: normalizeHttpUrl(input.instagramUrl, 'Instagram 主页链接'),
    youtubeUrl: normalizeHttpUrl(input.youtubeUrl, 'YouTube 主页链接'),
    linkedinUrl: normalizeHttpUrl(input.linkedinUrl, 'LinkedIn 主页链接'),
  };
}
