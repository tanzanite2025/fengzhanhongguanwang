import type {
  CompanyProductAdminCategory,
  CompanyProductAdminRecord,
  CompanyProductCategorySpecTemplateField,
  CompanyProductImage,
  CompanyProductSpecification,
} from '~/types/company-product-catalog';

const safeCompanyProductSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const safeCompanyUploadedImagePattern = /^\/uploads\/[0-9a-f-]{36}\.(?:avif|jpg|png|webp)$/i;

function invalidCompanyProductInput(message: string): Error {
  return createError({ statusCode: 400, statusMessage: message });
}

function normalizeCompanyProductText(value: unknown, label: string, maximumLength = 4000): string {
  if (typeof value !== 'string') {
    throw invalidCompanyProductInput(`${label} must be text`);
  }
  const normalized = value.trim();
  if (normalized.length > maximumLength) {
    throw invalidCompanyProductInput(`${label} is too long`);
  }
  return normalized;
}

function requireCompanyProductText(value: unknown, label: string, maximumLength = 200): string {
  const normalized = normalizeCompanyProductText(value, label, maximumLength);
  if (!normalized) {
    throw invalidCompanyProductInput(`${label} is required`);
  }
  return normalized;
}

function normalizeCompanyProductSlug(value: unknown, label: string): string {
  const slug = requireCompanyProductText(value, label, 100);
  if (!safeCompanyProductSlugPattern.test(slug)) {
    throw invalidCompanyProductInput(`${label} must contain lowercase English letters, numbers, and hyphens`);
  }
  return slug;
}

function normalizeCompanyProductStatus(value: unknown): 'draft' | 'published' | 'archived' {
  if (value === 'draft' || value === 'published' || value === 'archived') return value;
  throw invalidCompanyProductInput('Choose draft, published, or archived status');
}

function normalizeCompanyProductSortOrder(value: unknown): number {
  const sortOrder = Number(value ?? 0);
  if (!Number.isSafeInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000) {
    throw invalidCompanyProductInput('Sort order must be a whole number between 0 and 100000');
  }
  return sortOrder;
}

function normalizeCompanyProductImageUrl(value: unknown): string {
  if (value === undefined || value === null || value === '') return '';
  const imageUrl = normalizeCompanyProductText(value, 'Image URL', 512);
  if (imageUrl.startsWith('/images/')) return imageUrl;
  if (safeCompanyUploadedImagePattern.test(imageUrl)) return imageUrl;
  throw invalidCompanyProductInput('Choose a company website image or an uploaded product image');
}

function normalizeCompanyProductImages(value: unknown): CompanyProductImage[] {
  if (!Array.isArray(value) || value.length > 20) {
    throw invalidCompanyProductInput('A product can contain at most 20 images');
  }

  return value.map((candidate, index) => {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      throw invalidCompanyProductInput(`Product image ${index + 1} is invalid`);
    }
    const image = candidate as Record<string, unknown>;
    const url = normalizeCompanyProductImageUrl(image.url);
    if (!url) throw invalidCompanyProductInput(`Product image ${index + 1} must include an uploaded image`);
    return {
      url,
      altZh: normalizeCompanyProductText(image.altZh ?? '', `Image ${index + 1} Chinese alt text`, 240),
      altEn: normalizeCompanyProductText(image.altEn ?? '', `Image ${index + 1} English alt text`, 240),
    };
  });
}

function normalizeCompanyProductSpecifications(value: unknown): CompanyProductSpecification[] {
  if (!Array.isArray(value) || value.length > 40) {
    throw invalidCompanyProductInput('A product can contain at most 40 specification rows');
  }

  return value
    .filter((candidate) => candidate !== null && typeof candidate === 'object' && !Array.isArray(candidate))
    .map((candidate, index) => {
      const specification = candidate as Record<string, unknown>;
      return {
        labelZh: normalizeCompanyProductText(specification.labelZh ?? '', `Specification ${index + 1} Chinese name`, 100),
        labelEn: normalizeCompanyProductText(specification.labelEn ?? '', `Specification ${index + 1} English name`, 100),
        value: normalizeCompanyProductText(specification.value ?? '', `Specification ${index + 1} value`, 200),
        unit: normalizeCompanyProductText(specification.unit ?? '', `Specification ${index + 1} unit`, 32),
      };
    })
    .filter((specification) => specification.labelZh || specification.labelEn || specification.value || specification.unit);
}

function normalizeCompanyProductCategorySpecTemplate(
  value: unknown,
): CompanyProductCategorySpecTemplateField[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > 40) {
    throw invalidCompanyProductInput('A category can contain at most 40 specification template fields');
  }

  return value
    .filter((candidate) => candidate !== null && typeof candidate === 'object' && !Array.isArray(candidate))
    .map((candidate, index) => {
      const field = candidate as Record<string, unknown>;
      return {
        labelZh: normalizeCompanyProductText(field.labelZh ?? '', `Template field ${index + 1} Chinese name`, 100),
        labelEn: normalizeCompanyProductText(field.labelEn ?? '', `Template field ${index + 1} English name`, 100),
        unit: normalizeCompanyProductText(field.unit ?? '', `Template field ${index + 1} unit`, 32),
        placeholderZh: normalizeCompanyProductText(field.placeholderZh ?? '', `Template field ${index + 1} Chinese placeholder`, 120),
        placeholderEn: normalizeCompanyProductText(field.placeholderEn ?? '', `Template field ${index + 1} English placeholder`, 120),
      };
    })
    .filter((field) => field.labelZh || field.labelEn);
}

export function validateCompanyProductCategoryInput(
  value: unknown,
): Omit<CompanyProductAdminCategory, 'id' | 'productCount'> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw invalidCompanyProductInput('Category details are required');
  }

  const category = value as Record<string, unknown>;
  return {
    slug: normalizeCompanyProductSlug(category.slug, 'Category URL name'),
    nameZh: requireCompanyProductText(category.nameZh, 'Chinese category name'),
    nameEn: requireCompanyProductText(category.nameEn, 'English category name'),
    descriptionZh: normalizeCompanyProductText(category.descriptionZh ?? '', 'Chinese category description'),
    descriptionEn: normalizeCompanyProductText(category.descriptionEn ?? '', 'English category description'),
    coverImage: normalizeCompanyProductImageUrl(category.coverImage ?? ''),
    sortOrder: normalizeCompanyProductSortOrder(category.sortOrder),
    status: normalizeCompanyProductStatus(category.status),
    specTemplate: normalizeCompanyProductCategorySpecTemplate(category.specTemplate ?? []),
  };
}

export function validateCompanyProductInput(
  value: unknown,
): Omit<CompanyProductAdminRecord, 'id' | 'categorySlug' | 'updatedAt'> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw invalidCompanyProductInput('Product details are required');
  }

  const product = value as Record<string, unknown>;
  const categoryId = requireCompanyProductText(product.categoryId, 'Product category', 64);
  const images = normalizeCompanyProductImages(product.images ?? []);
  const status = normalizeCompanyProductStatus(product.status);

  if (status === 'published' && images.length === 0) {
    throw invalidCompanyProductInput('Upload at least one product image before publishing');
  }

  return {
    categoryId,
    slug: normalizeCompanyProductSlug(product.slug, 'Product URL name'),
    modelNumber: normalizeCompanyProductText(product.modelNumber ?? '', 'Model number', 100),
    nameZh: requireCompanyProductText(product.nameZh, 'Chinese product name'),
    nameEn: requireCompanyProductText(product.nameEn, 'English product name'),
    summaryZh: normalizeCompanyProductText(product.summaryZh ?? '', 'Chinese product summary', 500),
    summaryEn: normalizeCompanyProductText(product.summaryEn ?? '', 'English product summary', 500),
    descriptionZh: normalizeCompanyProductText(product.descriptionZh ?? '', 'Chinese product description'),
    descriptionEn: normalizeCompanyProductText(product.descriptionEn ?? '', 'English product description'),
    usageZh: normalizeCompanyProductText(product.usageZh ?? '', 'Chinese product use case', 2000),
    usageEn: normalizeCompanyProductText(product.usageEn ?? '', 'English product use case', 2000),
    customizationZh: normalizeCompanyProductText(product.customizationZh ?? '', 'Chinese customization details', 2000),
    customizationEn: normalizeCompanyProductText(product.customizationEn ?? '', 'English customization details', 2000),
    specificationNoteZh: normalizeCompanyProductText(product.specificationNoteZh ?? '', 'Chinese specification note', 1000),
    specificationNoteEn: normalizeCompanyProductText(product.specificationNoteEn ?? '', 'English specification note', 1000),
    specifications: normalizeCompanyProductSpecifications(product.specifications ?? []),
    images,
    sortOrder: normalizeCompanyProductSortOrder(product.sortOrder),
    featured: product.featured === true,
    status,
    metaTitleZh: normalizeCompanyProductText(product.metaTitleZh ?? '', 'Chinese search title', 180),
    metaTitleEn: normalizeCompanyProductText(product.metaTitleEn ?? '', 'English search title', 180),
    metaDescriptionZh: normalizeCompanyProductText(product.metaDescriptionZh ?? '', 'Chinese search description', 320),
    metaDescriptionEn: normalizeCompanyProductText(product.metaDescriptionEn ?? '', 'English search description', 320),
  };
}
