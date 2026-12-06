export type CompanyProductLocale = 'zh-CN' | 'en';

export interface CompanyProductSpecification {
  labelZh: string;
  labelEn: string;
  value: string;
  unit: string;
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
