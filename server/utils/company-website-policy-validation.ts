import type { CompanyWebsiteAdminPolicy } from '~/types/company-product-catalog';

const safeCompanyPolicySlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const safeCompanyPolicyDatePattern = /^\d{4}-\d{2}-\d{2}$/;

function invalidCompanyPolicyInput(message: string): Error {
  return createError({ statusCode: 400, statusMessage: message });
}

function normalizePolicyText(value: unknown, label: string, maximumLength = 20000): string {
  if (typeof value !== 'string') {
    throw invalidCompanyPolicyInput(`${label}必须为文本格式`);
  }
  const normalized = value.trim();
  if (normalized.length > maximumLength) {
    throw invalidCompanyPolicyInput(`${label}长度超出限制（最多 ${maximumLength} 字）`);
  }
  return normalized;
}

function requirePolicyText(value: unknown, label: string, maximumLength = 20000): string {
  const normalized = normalizePolicyText(value, label, maximumLength);
  if (!normalized) {
    throw invalidCompanyPolicyInput(`请填写${label}`);
  }
  return normalized;
}

function normalizePolicySlug(value: unknown): string {
  const slug = requirePolicyText(value, '政策 URL 标识', 100);
  if (!safeCompanyPolicySlugPattern.test(slug)) {
    throw invalidCompanyPolicyInput('政策 URL 标识仅支持小写英文字母、数字和短横线（如 cookie-policy）');
  }
  return slug;
}

function normalizePolicyStatus(value: unknown): 'draft' | 'published' | 'archived' {
  if (value === 'draft' || value === 'published' || value === 'archived') return value;
  throw invalidCompanyPolicyInput('请选择有效的发布状态（草稿、已发布或已归档）');
}

function normalizePolicySortOrder(value: unknown): number {
  const sortOrder = Number(value ?? 0);
  if (!Number.isSafeInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000) {
    throw invalidCompanyPolicyInput('排序值必须为 0 到 100000 之间的整数');
  }
  return sortOrder;
}

function normalizePolicyEffectiveDate(value: unknown): string {
  const effectiveDate = requirePolicyText(value, '生效日期', 32);
  if (!safeCompanyPolicyDatePattern.test(effectiveDate)) {
    throw invalidCompanyPolicyInput('生效日期格式应为 YYYY-MM-DD');
  }
  return effectiveDate;
}

export function validateCompanyWebsitePolicyInput(
  value: unknown,
): Omit<CompanyWebsiteAdminPolicy, 'id' | 'updatedAt'> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw invalidCompanyPolicyInput('缺少政策文档表单内容');
  }

  const record = value as Record<string, unknown>;
  const status = normalizePolicyStatus(record.status);

  return {
    slug: normalizePolicySlug(record.slug),
    titleZh: requirePolicyText(record.titleZh, '中文政策名称', 160),
    titleEn: requirePolicyText(record.titleEn, '英文政策名称', 160),
    summaryZh: normalizePolicyText(record.summaryZh ?? '', '中文摘要说明', 500),
    summaryEn: normalizePolicyText(record.summaryEn ?? '', '英文摘要说明', 500),
    contentZh: requirePolicyText(record.contentZh, '中文正文内容', 30000),
    contentEn: requirePolicyText(record.contentEn, '英文正文内容', 30000),
    version: requirePolicyText(record.version, '版本号', 32),
    effectiveDate: normalizePolicyEffectiveDate(record.effectiveDate),
    sortOrder: normalizePolicySortOrder(record.sortOrder),
    status,
  };
}
