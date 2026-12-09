export type CompanyProductLocale = 'zh-CN' | 'en';

export interface CompanyProductSpecification {
  labelZh: string;
  labelEn: string;
  value: string;
  unit: string;
}

export interface CompanyProductCategorySpecTemplateField {
  labelZh: string;
  labelEn: string;
  unit: string;
  placeholderZh: string;
  placeholderEn: string;
}

export interface CompanyProductImage {
  url: string;
  altZh: string;
  altEn: string;
}

export interface CompanyProductCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  coverImage: string;
  productCount: number;
  sortOrder: number;
}

export interface CompanyProductSummary {
  id: string;
  slug: string;
  modelNumber: string;
  categorySlug: string;
  categoryName: string;
  name: string;
  summary: string;
  primaryImage: string;
  primaryImageAlt: string;
  specifications: CompanyProductSpecification[];
  featured: boolean;
}

export interface CompanyProductDetail extends CompanyProductSummary {
  description: string;
  usage: string;
  customization: string;
  specificationNote: string;
  images: CompanyProductImage[];
  metaTitle: string;
  metaDescription: string;
}

export interface CompanyProductAdminCategory {
  id: string;
  slug: string;
  nameZh: string;
  nameEn: string;
  descriptionZh: string;
  descriptionEn: string;
  coverImage: string;
  sortOrder: number;
  status: 'draft' | 'published' | 'archived';
  specTemplate: CompanyProductCategorySpecTemplateField[];
  productCount: number;
}

export interface CompanyProductAdminRecord {
  id: string;
  categoryId: string;
  categorySlug: string;
  slug: string;
  modelNumber: string;
  nameZh: string;
  nameEn: string;
  summaryZh: string;
  summaryEn: string;
  descriptionZh: string;
  descriptionEn: string;
  usageZh: string;
  usageEn: string;
  customizationZh: string;
  customizationEn: string;
  specificationNoteZh: string;
  specificationNoteEn: string;
  specifications: CompanyProductSpecification[];
  images: CompanyProductImage[];
  sortOrder: number;
  featured: boolean;
  status: 'draft' | 'published' | 'archived';
  metaTitleZh: string;
  metaTitleEn: string;
  metaDescriptionZh: string;
  metaDescriptionEn: string;
  updatedAt: string;
}

export interface CompanyProductCatalogPayload {
  locale: CompanyProductLocale;
  categories: CompanyProductCategory[];
  featuredProducts: CompanyProductSummary[];
}

export interface CompanyProductAdminCatalogPayload {
  categories: CompanyProductAdminCategory[];
  products: CompanyProductAdminRecord[];
}

export interface CompanyWebsiteAdminAccount {
  id: string;
  username: string;
  role: 'owner' | 'admin';
  status: 'active' | 'disabled';
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
}

export interface CompanyWebsiteAdminAccountPayload {
  currentAccount: Pick<CompanyWebsiteAdminAccount, 'id' | 'username' | 'role'>;
  accounts: CompanyWebsiteAdminAccount[];
}

export interface CompanyProductAdminMutation {
  entity: 'category' | 'product';
  operation: 'create' | 'update' | 'delete';
  id?: string;
  values?: Record<string, unknown>;
}

export interface CompanyWebsitePublicDocument {
  id: string;
  slug: string;
  title: string;
  description: string;
  categoryLabel: string;
  version: string;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  updatedAt: string;
}

export interface CompanyWebsiteAdminDocument {
  id: string;
  slug: string;
  titleZh: string;
  titleEn: string;
  descriptionZh: string;
  descriptionEn: string;
  categoryLabelZh: string;
  categoryLabelEn: string;
  version: string;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  sortOrder: number;
  status: 'draft' | 'published' | 'archived';
  updatedAt: string;
}

export interface CompanyWebsiteAdminDocumentPayload {
  documents: CompanyWebsiteAdminDocument[];
}

export interface CompanyWebsitePublicDocumentPayload {
  locale: CompanyProductLocale;
  documents: CompanyWebsitePublicDocument[];
}

export interface CompanyWebsiteAdminDocumentMutation {
  operation: 'create' | 'update' | 'delete';
  id?: string;
  values?: Record<string, unknown>;
}

export interface CompanyWebsiteSiteSettings {
  phone: string;
  email: string;
  wechatId: string;
  wechatQrImage: string;
  whatsappUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  linkedinUrl: string;
  updatedAt: string;
}

export type CompanyWebsiteInquiryStatus = 'new' | 'contacted' | 'archived';

export interface CompanyWebsiteInquiry {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  country: string;
  productInterest: string;
  message: string;
  locale: CompanyProductLocale;
  sourcePage: string;
  clientIp: string;
  status: CompanyWebsiteInquiryStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyWebsiteAdminInquiryPayload {
  inquiries: CompanyWebsiteInquiry[];
}

export interface CompanyWebsiteAdminInquiryMutation {
  operation: 'update' | 'delete';
  id: string;
  status?: CompanyWebsiteInquiryStatus;
  adminNote?: string;
}

export interface CompanyWebsitePublicPolicy {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  version: string;
  effectiveDate: string;
  updatedAt: string;
}

export interface CompanyWebsiteAdminPolicy {
  id: string;
  slug: string;
  titleZh: string;
  titleEn: string;
  summaryZh: string;
  summaryEn: string;
  contentZh: string;
  contentEn: string;
  version: string;
  effectiveDate: string;
  sortOrder: number;
  status: 'draft' | 'published' | 'archived';
  updatedAt: string;
}

export interface CompanyWebsiteAdminPolicyPayload {
  policies: CompanyWebsiteAdminPolicy[];
}

export interface CompanyWebsitePublicPolicyPayload {
  locale: CompanyProductLocale;
  policies: CompanyWebsitePublicPolicy[];
}

export interface CompanyWebsiteAdminPolicyMutation {
  operation: 'create' | 'update' | 'delete';
  id?: string;
  values?: Record<string, unknown>;
}
