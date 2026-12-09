import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { H3Event } from 'h3';
import {
  builtInCarbonRimCategoryDefinition,
  initialCompanyWebsiteProductCategories,
  initialCompanyWebsiteProducts,
} from '../data/company-website-initial-product-catalog';
import { initialCompanyWebsitePolicies } from '../data/company-website-initial-policies';
import { ensureCompanyWebsiteAdminOwnerAccount } from './company-website-admin-account-database';
import type {
  CompanyProductAdminCatalogPayload,
  CompanyProductAdminCategory,
  CompanyProductAdminRecord,
  CompanyProductCatalogPayload,
  CompanyProductCategory,
  CompanyProductCategorySpecTemplateField,
  CompanyProductDetail,
  CompanyProductImage,
  CompanyProductLocale,
  CompanyProductSpecification,
  CompanyProductSummary,
  CompanyWebsiteAdminDocument,
  CompanyWebsiteAdminPolicy,
  CompanyWebsitePublicDocument,
  CompanyWebsitePublicPolicy,
  CompanyWebsiteSiteSettings,
} from '~/types/company-product-catalog';

interface ProductCategoryDatabaseRow {
  id: string;
  slug: string;
  name_zh: string;
  name_en: string;
  description_zh: string;
  description_en: string;
  cover_image: string;
  sort_order: number;
  status: string;
  spec_template_json: string;
  product_count: number;
}

interface ProductDatabaseRow {
  id: string;
  category_id: string;
  category_slug: string;
  category_name_zh: string;
  category_name_en: string;
  category_status: string;
  slug: string;
  model_number: string;
  name_zh: string;
  name_en: string;
  summary_zh: string;
  summary_en: string;
  description_zh: string;
  description_en: string;
  usage_zh: string;
  usage_en: string;
  customization_zh: string;
  customization_en: string;
  specification_note_zh: string;
  specification_note_en: string;
  specifications_json: string;
  images_json: string;
  sort_order: number;
  featured: number;
  status: string;
  meta_title_zh: string;
  meta_title_en: string;
  meta_description_zh: string;
  meta_description_en: string;
  updated_at: string;
}

interface CompanyDocumentDatabaseRow {
  id: string;
  slug: string;
  title_zh: string;
  title_en: string;
  description_zh: string;
  description_en: string;
  category_label_zh: string;
  category_label_en: string;
  version: string;
  file_url: string;
  file_name: string;
  file_size: number;
  sort_order: number;
  status: string;
  created_at: string;
  updated_at: string;
}

interface CompanyPolicyDatabaseRow {
  id: string;
  slug: string;
  title_zh: string;
  title_en: string;
  summary_zh: string;
  summary_en: string;
  content_zh: string;
  content_en: string;
  version: string;
  effective_date: string;
  sort_order: number;
  status: string;
  created_at: string;
  updated_at: string;
}

const DEFAULT_CONTACT_SITE_SETTINGS: Omit<CompanyWebsiteSiteSettings, 'updatedAt'> = {
  phone: '+86 17350519795',
  email: '',
  wechatId: '',
  wechatQrImage: '/images/fengzhanhong-wechat-qr.jpg',
  whatsappUrl: '',
  facebookUrl: '',
  instagramUrl: '',
  youtubeUrl: '',
  linkedinUrl: '',
};

const companyProductDatabaseGlobalKey = '__fengzhanhongCompanyProductDatabase';
type CompanyProductDatabaseGlobal = typeof globalThis & {
  [companyProductDatabaseGlobalKey]?: Database.Database;
};

export function normalizeCompanyProductLocale(locale: unknown): CompanyProductLocale {
  return locale === 'en' || locale === 'en-US' || locale === 'en-GB' ? 'en' : 'zh-CN';
}

function parseProductJson<Value>(json: string): Value {
  try {
    return JSON.parse(json) as Value;
  } catch {
    return [] as Value;
  }
}

function mapAdminCategory(row: ProductCategoryDatabaseRow): CompanyProductAdminCategory {
  return {
    id: row.id,
    slug: row.slug,
    nameZh: row.name_zh,
    nameEn: row.name_en,
    descriptionZh: row.description_zh,
    descriptionEn: row.description_en,
    coverImage: row.cover_image,
    sortOrder: row.sort_order,
    status: row.status as CompanyProductAdminCategory['status'],
    specTemplate: parseProductJson<CompanyProductCategorySpecTemplateField[]>(row.spec_template_json || '[]'),
    productCount: row.product_count,
  };
}

function mapAdminProduct(row: ProductDatabaseRow): CompanyProductAdminRecord {
  return {
    id: row.id,
    categoryId: row.category_id,
    categorySlug: row.category_slug,
    slug: row.slug,
    modelNumber: row.model_number,
    nameZh: row.name_zh,
    nameEn: row.name_en,
    summaryZh: row.summary_zh,
    summaryEn: row.summary_en,
    descriptionZh: row.description_zh,
    descriptionEn: row.description_en,
    usageZh: row.usage_zh,
    usageEn: row.usage_en,
    customizationZh: row.customization_zh,
    customizationEn: row.customization_en,
    specificationNoteZh: row.specification_note_zh,
    specificationNoteEn: row.specification_note_en,
    specifications: parseProductJson<CompanyProductSpecification[]>(row.specifications_json),
    images: parseProductJson<CompanyProductImage[]>(row.images_json),
    sortOrder: row.sort_order,
    featured: row.featured === 1,
    status: row.status as CompanyProductAdminRecord['status'],
    metaTitleZh: row.meta_title_zh,
    metaTitleEn: row.meta_title_en,
    metaDescriptionZh: row.meta_description_zh,
    metaDescriptionEn: row.meta_description_en,
    updatedAt: row.updated_at,
  };
}

function mapProductSummary(row: ProductDatabaseRow, locale: CompanyProductLocale): CompanyProductSummary {
  const images = parseProductJson<CompanyProductImage[]>(row.images_json);
  const image = images[0];
  return {
    id: row.id,
    slug: row.slug,
    modelNumber: row.model_number,
    categorySlug: row.category_slug,
    categoryName: locale === 'en' ? row.category_name_en : row.category_name_zh,
    name: locale === 'en' ? row.name_en : row.name_zh,
    summary: locale === 'en' ? row.summary_en : row.summary_zh,
    primaryImage: image?.url || '',
    primaryImageAlt: image ? (locale === 'en' ? image.altEn : image.altZh) : '',
    specifications: parseProductJson<CompanyProductSpecification[]>(row.specifications_json),
    featured: row.featured === 1,
  };
}

function mapProductDetail(row: ProductDatabaseRow, locale: CompanyProductLocale): CompanyProductDetail {
  const images = parseProductJson<CompanyProductImage[]>(row.images_json);
  return {
    ...mapProductSummary(row, locale),
    description: locale === 'en' ? row.description_en : row.description_zh,
    usage: locale === 'en' ? row.usage_en : row.usage_zh,
    customization: locale === 'en' ? row.customization_en : row.customization_zh,
    specificationNote: locale === 'en' ? row.specification_note_en : row.specification_note_zh,
    images,
    metaTitle: locale === 'en' ? row.meta_title_en : row.meta_title_zh,
    metaDescription: locale === 'en' ? row.meta_description_en : row.meta_description_zh,
  };
}

function migrateCompanyProductDatabaseToCompleteProductCatalog(database: Database.Database): void {
  const now = new Date().toISOString();
  const findCategoryId = database.prepare('SELECT id FROM product_categories WHERE slug = ?');
  const upsertCategory = database.prepare(`
    INSERT INTO product_categories (
      id, slug, name_zh, name_en, description_zh, description_en,
      cover_image, sort_order, status, created_at, updated_at
    ) VALUES (
      @id, @slug, @nameZh, @nameEn, @descriptionZh, @descriptionEn,
      @coverImage, @sortOrder, 'published', @now, @now
    )
    ON CONFLICT(slug) DO UPDATE SET
      name_zh = excluded.name_zh,
      name_en = excluded.name_en,
      description_zh = excluded.description_zh,
      description_en = excluded.description_en,
      cover_image = excluded.cover_image,
      sort_order = excluded.sort_order,
      status = 'published',
      updated_at = excluded.updated_at
  `);
  const upsertProduct = database.prepare(`
    INSERT INTO products (
      id, category_id, slug, model_number, name_zh, name_en, summary_zh, summary_en,
      description_zh, description_en, usage_zh, usage_en, customization_zh,
      customization_en, specification_note_zh, specification_note_en,
      specifications_json, images_json, sort_order, featured, status,
      meta_title_zh, meta_title_en, meta_description_zh, meta_description_en,
      created_at, updated_at
    ) VALUES (
      @id, @categoryId, @slug, @modelNumber, @nameZh, @nameEn, @summaryZh, @summaryEn,
      @descriptionZh, @descriptionEn, @usageZh, @usageEn, @customizationZh,
      @customizationEn, @specificationNoteZh, @specificationNoteEn,
      @specificationsJson, @imagesJson, @sortOrder, @featured, 'published',
      @metaTitleZh, @metaTitleEn, @metaDescriptionZh, @metaDescriptionEn, @now, @now
    )
    ON CONFLICT(slug) DO UPDATE SET
      category_id = excluded.category_id,
      model_number = excluded.model_number,
      name_zh = excluded.name_zh,
      name_en = excluded.name_en,
      summary_zh = excluded.summary_zh,
      summary_en = excluded.summary_en,
      description_zh = excluded.description_zh,
      description_en = excluded.description_en,
      usage_zh = excluded.usage_zh,
      usage_en = excluded.usage_en,
      customization_zh = excluded.customization_zh,
      customization_en = excluded.customization_en,
      specification_note_zh = excluded.specification_note_zh,
      specification_note_en = excluded.specification_note_en,
      specifications_json = excluded.specifications_json,
      images_json = excluded.images_json,
      sort_order = excluded.sort_order,
      featured = excluded.featured,
      status = 'published',
      meta_title_zh = excluded.meta_title_zh,
      meta_title_en = excluded.meta_title_en,
      meta_description_zh = excluded.meta_description_zh,
      meta_description_en = excluded.meta_description_en,
      updated_at = excluded.updated_at
  `);

  const migrateCatalogInTransaction = database.transaction(() => {
    for (const category of initialCompanyWebsiteProductCategories) {
      upsertCategory.run({ ...category, id: randomUUID(), now });
    }

    for (const product of initialCompanyWebsiteProducts) {
      const category = findCategoryId.get(product.categorySlug) as { id: string } | undefined;
      if (!category) {
        throw new Error(`Product category ${product.categorySlug} is missing from the initial catalog`);
      }

      const {
        categorySlug,
        specifications,
        image,
        imageAltZh,
        imageAltEn,
        featured,
        ...fields
      } = product;
      upsertProduct.run({
        ...fields,
        id: randomUUID(),
        categoryId: category.id,
        metaTitleZh: product.nameZh,
        metaTitleEn: product.nameEn,
        metaDescriptionZh: product.summaryZh,
        metaDescriptionEn: product.summaryEn,
        specificationsJson: JSON.stringify(specifications.map(([labelZh, labelEn, value, unit]) => ({
          labelZh,
          labelEn,
          value,
          unit,
        }))),
        imagesJson: JSON.stringify([{ url: image, altZh: imageAltZh, altEn: imageAltEn }]),
        featured: featured ? 1 : 0,
        now,
      });
    }

    database.pragma('user_version = 3');
  });

  migrateCatalogInTransaction();
}

function createCompanyProductDatabase(databaseFilePath: string): Database.Database {
  if (databaseFilePath !== ':memory:') {
    mkdirSync(dirname(databaseFilePath), { recursive: true });
  }

  const database = new Database(databaseFilePath);
  database.pragma('journal_mode = WAL');
  database.pragma('foreign_keys = ON');
  const isNewCompanyProductDatabase = !database.prepare(
    "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'product_categories'",
  ).get();
  const databaseSchemaVersion = Number(database.pragma('user_version', { simple: true }));

  if (databaseSchemaVersion > 7) {
    database.close();
    throw new Error('Product database schema is newer than this application version');
  }

  if (databaseSchemaVersion < 1) {
    database.transaction(() => {
      database.exec(`
    CREATE TABLE IF NOT EXISTS product_categories (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name_zh TEXT NOT NULL,
      name_en TEXT NOT NULL,
      description_zh TEXT NOT NULL DEFAULT '',
      description_en TEXT NOT NULL DEFAULT '',
      cover_image TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('draft', 'published', 'archived')),
      spec_template_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL REFERENCES product_categories(id) ON DELETE RESTRICT,
      slug TEXT NOT NULL UNIQUE,
      model_number TEXT NOT NULL DEFAULT '',
      name_zh TEXT NOT NULL,
      name_en TEXT NOT NULL DEFAULT '',
      summary_zh TEXT NOT NULL DEFAULT '',
      summary_en TEXT NOT NULL DEFAULT '',
      description_zh TEXT NOT NULL DEFAULT '',
      description_en TEXT NOT NULL DEFAULT '',
      usage_zh TEXT NOT NULL DEFAULT '',
      usage_en TEXT NOT NULL DEFAULT '',
      customization_zh TEXT NOT NULL DEFAULT '',
      customization_en TEXT NOT NULL DEFAULT '',
      specification_note_zh TEXT NOT NULL DEFAULT '',
      specification_note_en TEXT NOT NULL DEFAULT '',
      specifications_json TEXT NOT NULL DEFAULT '[]',
      images_json TEXT NOT NULL DEFAULT '[]',
      sort_order INTEGER NOT NULL DEFAULT 0,
      featured INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'published', 'archived')),
      meta_title_zh TEXT NOT NULL DEFAULT '',
      meta_title_en TEXT NOT NULL DEFAULT '',
      meta_description_zh TEXT NOT NULL DEFAULT '',
      meta_description_en TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS products_category_status_sort
      ON products(category_id, status, sort_order);
    CREATE INDEX IF NOT EXISTS products_status_featured_sort
      ON products(status, featured, sort_order);
      `);
      database.pragma('user_version = 1');
    })();
  }

  if (databaseSchemaVersion < 2) {
    database.transaction(() => {
      database.exec(`
        CREATE TABLE IF NOT EXISTS admin_users (
          id TEXT PRIMARY KEY,
          username TEXT NOT NULL COLLATE NOCASE UNIQUE,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL CHECK(role IN ('owner', 'admin')),
          status TEXT NOT NULL CHECK(status IN ('active', 'disabled')),
          session_version INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          last_login_at TEXT
        );

        CREATE INDEX IF NOT EXISTS admin_users_status_role
          ON admin_users(status, role);
      `);
      database.pragma('user_version = 2');
    })();
  }

  if (isNewCompanyProductDatabase) {
    const now = new Date().toISOString();
    const insertCategory = database.prepare(`
      INSERT INTO product_categories
        (id, slug, name_zh, name_en, description_zh, description_en, cover_image, sort_order, status, spec_template_json, created_at, updated_at)
      VALUES
        (@id, @slug, @nameZh, @nameEn, @descriptionZh, @descriptionEn, @coverImage, @sortOrder, 'published', @specTemplateJson, @now, @now)
    `);
    const insertStarterCategories = database.transaction(() => {
      for (const category of initialCompanyWebsiteProductCategories) {
        insertCategory.run({
          ...category,
          id: randomUUID(),
          specTemplateJson: JSON.stringify(category.specTemplate || []),
          now,
        });
      }
    });
    insertStarterCategories();
  }

  if (isNewCompanyProductDatabase) {
    const now = new Date().toISOString();
    const findCategoryId = database.prepare('SELECT id FROM product_categories WHERE slug = ?');
    const insertProduct = database.prepare(`
      INSERT INTO products (
        id, category_id, slug, model_number, name_zh, name_en, summary_zh, summary_en,
        description_zh, description_en, usage_zh, usage_en, customization_zh,
        customization_en, specification_note_zh, specification_note_en,
        specifications_json, images_json, sort_order, featured, status,
        meta_title_zh, meta_title_en, meta_description_zh, meta_description_en,
        created_at, updated_at
      ) VALUES (
        @id, @categoryId, @slug, @modelNumber, @nameZh, @nameEn, @summaryZh, @summaryEn,
        @descriptionZh, @descriptionEn, @usageZh, @usageEn, @customizationZh,
        @customizationEn, @specificationNoteZh, @specificationNoteEn,
        @specificationsJson, @imagesJson, @sortOrder, @featured, 'published',
        @nameZh, @nameEn, @summaryZh, @summaryEn, @now, @now
      )
    `);
    const insertStarterProducts = database.transaction(() => {
      for (const product of initialCompanyWebsiteProducts) {
        const category = findCategoryId.get(product.categorySlug) as { id: string } | undefined;
        if (!category) continue;
        const { categorySlug, specifications, image, imageAltZh, imageAltEn, featured, ...fields } = product;
        insertProduct.run({
          ...fields,
          id: randomUUID(),
          categoryId: category.id,
          specificationsJson: JSON.stringify(specifications.map(([labelZh, labelEn, value, unit]) => ({ labelZh, labelEn, value, unit }))),
          imagesJson: JSON.stringify([{ url: image, altZh: imageAltZh, altEn: imageAltEn }]),
          featured: featured ? 1 : 0,
          now,
        });
      }
    });
    insertStarterProducts();
    database.exec(`
      CREATE TABLE IF NOT EXISTS company_documents (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        title_zh TEXT NOT NULL,
        title_en TEXT NOT NULL DEFAULT '',
        description_zh TEXT NOT NULL DEFAULT '',
        description_en TEXT NOT NULL DEFAULT '',
        category_label_zh TEXT NOT NULL DEFAULT '',
        category_label_en TEXT NOT NULL DEFAULT '',
        version TEXT NOT NULL DEFAULT '',
        file_url TEXT NOT NULL DEFAULT '',
        file_name TEXT NOT NULL DEFAULT '',
        file_size INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'published', 'archived')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS company_documents_status_sort
        ON company_documents(status, sort_order);

      CREATE TABLE IF NOT EXISTS company_site_settings (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS company_inquiries (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        company TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        country TEXT NOT NULL DEFAULT '',
        product_interest TEXT NOT NULL DEFAULT '',
        message TEXT NOT NULL,
        locale TEXT NOT NULL DEFAULT 'zh-CN',
        source_page TEXT NOT NULL DEFAULT '',
        client_ip TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'contacted', 'archived')),
        admin_note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS company_inquiries_status_created
        ON company_inquiries(status, created_at DESC);

      CREATE TABLE IF NOT EXISTS company_policies (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        title_zh TEXT NOT NULL,
        title_en TEXT NOT NULL DEFAULT '',
        summary_zh TEXT NOT NULL DEFAULT '',
        summary_en TEXT NOT NULL DEFAULT '',
        content_zh TEXT NOT NULL DEFAULT '',
        content_en TEXT NOT NULL DEFAULT '',
        version TEXT NOT NULL DEFAULT 'v1.0',
        effective_date TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'published', 'archived')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS company_policies_status_sort
        ON company_policies(status, sort_order);
    `);
    const settingsNow = new Date().toISOString();
    database.prepare(
      'INSERT OR IGNORE INTO company_site_settings (key, value_json, updated_at) VALUES (?, ?, ?)',
    ).run('contact_channels', JSON.stringify(DEFAULT_CONTACT_SITE_SETTINGS), settingsNow);
    const seedPolicyStatement = database.prepare(`
      INSERT OR IGNORE INTO company_policies (
        id, slug, title_zh, title_en, summary_zh, summary_en,
        content_zh, content_en, version, effective_date,
        sort_order, status, created_at, updated_at
      ) VALUES (
        @id, @slug, @titleZh, @titleEn, @summaryZh, @summaryEn,
        @contentZh, @contentEn, @version, @effectiveDate,
        @sortOrder, @status, @now, @now
      )
    `);
    for (const policy of initialCompanyWebsitePolicies) {
      seedPolicyStatement.run({ ...policy, id: randomUUID(), now: settingsNow });
    }
    database.pragma('user_version = 8');
  } else {
    if (databaseSchemaVersion < 3) {
      migrateCompanyProductDatabaseToCompleteProductCatalog(database);
    }
    if (databaseSchemaVersion < 4) {
      database.transaction(() => {
        const columns = database.prepare('PRAGMA table_info(product_categories)').all() as Array<{ name: string }>;
        if (!columns.some((column) => column.name === 'spec_template_json')) {
          database.exec("ALTER TABLE product_categories ADD COLUMN spec_template_json TEXT NOT NULL DEFAULT '[]'");
        }
        const now = new Date().toISOString();
        const existingCarbonRimCategory = database.prepare(
          'SELECT id, spec_template_json FROM product_categories WHERE slug = ?',
        ).get(builtInCarbonRimCategoryDefinition.slug) as { id: string; spec_template_json: string } | undefined;

        if (!existingCarbonRimCategory) {
          database.prepare(`
            INSERT INTO product_categories (
              id, slug, name_zh, name_en, description_zh, description_en,
              cover_image, sort_order, status, spec_template_json, created_at, updated_at
            ) VALUES (
              @id, @slug, @nameZh, @nameEn, @descriptionZh, @descriptionEn,
              @coverImage, @sortOrder, 'published', @specTemplateJson, @now, @now
            )
          `).run({
            ...builtInCarbonRimCategoryDefinition,
            id: randomUUID(),
            specTemplateJson: JSON.stringify(builtInCarbonRimCategoryDefinition.specTemplate),
            now,
          });
        } else if (!existingCarbonRimCategory.spec_template_json || existingCarbonRimCategory.spec_template_json === '[]') {
          database.prepare('UPDATE product_categories SET spec_template_json = ?, updated_at = ? WHERE id = ?').run(
            JSON.stringify(builtInCarbonRimCategoryDefinition.specTemplate),
            now,
            existingCarbonRimCategory.id,
          );
        }
        database.pragma('user_version = 4');
      })();
    }
    if (databaseSchemaVersion < 5) {
      database.transaction(() => {
        database.exec(`
          CREATE TABLE IF NOT EXISTS company_documents (
            id TEXT PRIMARY KEY,
            slug TEXT NOT NULL UNIQUE,
            title_zh TEXT NOT NULL,
            title_en TEXT NOT NULL DEFAULT '',
            description_zh TEXT NOT NULL DEFAULT '',
            description_en TEXT NOT NULL DEFAULT '',
            category_label_zh TEXT NOT NULL DEFAULT '',
            category_label_en TEXT NOT NULL DEFAULT '',
            version TEXT NOT NULL DEFAULT '',
            file_url TEXT NOT NULL DEFAULT '',
            file_name TEXT NOT NULL DEFAULT '',
            file_size INTEGER NOT NULL DEFAULT 0,
            sort_order INTEGER NOT NULL DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'published', 'archived')),
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );

          CREATE INDEX IF NOT EXISTS company_documents_status_sort
            ON company_documents(status, sort_order);
        `);
        database.pragma('user_version = 5');
      })();
    }
    if (databaseSchemaVersion < 6) {
      database.transaction(() => {
        database.exec(`
          CREATE TABLE IF NOT EXISTS company_site_settings (
            key TEXT PRIMARY KEY,
            value_json TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );
        `);
        const settingsNow = new Date().toISOString();
        database.prepare(
          'INSERT OR IGNORE INTO company_site_settings (key, value_json, updated_at) VALUES (?, ?, ?)',
        ).run('contact_channels', JSON.stringify(DEFAULT_CONTACT_SITE_SETTINGS), settingsNow);
        database.pragma('user_version = 6');
      })();
    }
    if (databaseSchemaVersion < 7) {
      database.transaction(() => {
        database.exec(`
          CREATE TABLE IF NOT EXISTS company_inquiries (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            company TEXT NOT NULL DEFAULT '',
            email TEXT NOT NULL DEFAULT '',
            phone TEXT NOT NULL DEFAULT '',
            country TEXT NOT NULL DEFAULT '',
            product_interest TEXT NOT NULL DEFAULT '',
            message TEXT NOT NULL,
            locale TEXT NOT NULL DEFAULT 'zh-CN',
            source_page TEXT NOT NULL DEFAULT '',
            client_ip TEXT NOT NULL DEFAULT '',
            status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'contacted', 'archived')),
            admin_note TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );

          CREATE INDEX IF NOT EXISTS company_inquiries_status_created
            ON company_inquiries(status, created_at DESC);
        `);
        database.pragma('user_version = 7');
      })();
    }
    if (databaseSchemaVersion < 8) {
      database.transaction(() => {
        database.exec(`
          CREATE TABLE IF NOT EXISTS company_policies (
            id TEXT PRIMARY KEY,
            slug TEXT NOT NULL UNIQUE,
            title_zh TEXT NOT NULL,
            title_en TEXT NOT NULL DEFAULT '',
            summary_zh TEXT NOT NULL DEFAULT '',
            summary_en TEXT NOT NULL DEFAULT '',
            content_zh TEXT NOT NULL DEFAULT '',
            content_en TEXT NOT NULL DEFAULT '',
            version TEXT NOT NULL DEFAULT 'v1.0',
            effective_date TEXT NOT NULL DEFAULT '',
            sort_order INTEGER NOT NULL DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'published', 'archived')),
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );

          CREATE INDEX IF NOT EXISTS company_policies_status_sort
            ON company_policies(status, sort_order);
        `);
        const now = new Date().toISOString();
        const seedPolicyStatement = database.prepare(`
          INSERT OR IGNORE INTO company_policies (
            id, slug, title_zh, title_en, summary_zh, summary_en,
            content_zh, content_en, version, effective_date,
            sort_order, status, created_at, updated_at
          ) VALUES (
            @id, @slug, @titleZh, @titleEn, @summaryZh, @summaryEn,
            @contentZh, @contentEn, @version, @effectiveDate,
            @sortOrder, @status, @now, @now
          )
        `);
        for (const policy of initialCompanyWebsitePolicies) {
          seedPolicyStatement.run({ ...policy, id: randomUUID(), now });
        }
        database.pragma('user_version = 8');
      })();
    }
  }

  return database;
}

export function getCompanyProductDatabase(event: H3Event): Database.Database {
  const globalDatabase = globalThis as CompanyProductDatabaseGlobal;
  const existingDatabase = globalDatabase[companyProductDatabaseGlobalKey];
  if (existingDatabase) return existingDatabase;

  const runtimeConfig = useRuntimeConfig(event);
  const configuredPath = String(runtimeConfig.productDatabasePath || '.data/company-website-products.sqlite');
  const databasePath = configuredPath === ':memory:' ? configuredPath : resolve(configuredPath);
  const database = createCompanyProductDatabase(databasePath);
  ensureCompanyWebsiteAdminOwnerAccount(
    database,
    String(runtimeConfig.adminUsername || ''),
    String(runtimeConfig.adminPassword || ''),
  );
  globalDatabase[companyProductDatabaseGlobalKey] = database;
  return database;
}

export function listPublishedCompanyProductCategories(
  database: Database.Database,
  locale: CompanyProductLocale,
): CompanyProductCategory[] {
  const localizedName = locale === 'en' ? 'name_en' : 'name_zh';
  const localizedDescription = locale === 'en' ? 'description_en' : 'description_zh';
  const rows = database.prepare(`
    SELECT
      categories.id,
      categories.slug,
      categories.${localizedName} AS name,
      categories.${localizedDescription} AS description,
      categories.cover_image,
      categories.sort_order,
      COUNT(products.id) AS product_count
    FROM product_categories AS categories
    LEFT JOIN products ON products.category_id = categories.id AND products.status = 'published'
    WHERE categories.status = 'published'
    GROUP BY categories.id
    ORDER BY categories.sort_order ASC, categories.name_zh ASC
  `).all() as Array<{
    id: string;
    slug: string;
    name: string;
    description: string;
    cover_image: string;
    sort_order: number;
    product_count: number;
  }>;

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name || (locale === 'en' ? row.slug : row.slug),
    description: row.description || '',
    coverImage: row.cover_image,
    productCount: row.product_count,
    sortOrder: row.sort_order,
  }));
}

function listProductRows(database: Database.Database, locale?: CompanyProductLocale): ProductDatabaseRow[] {
  const localizedCategoryFields = locale === 'en'
    ? 'category.name_en AS category_name_zh, category.name_en AS category_name_en'
    : locale === 'zh-CN'
      ? 'category.name_zh AS category_name_zh, category.name_zh AS category_name_en'
      : 'category.name_zh AS category_name_zh, category.name_en AS category_name_en';
  return database.prepare(`
    SELECT products.*, category.slug AS category_slug,
      ${localizedCategoryFields}, category.status AS category_status
    FROM products
    INNER JOIN product_categories AS category ON category.id = products.category_id
  `).all() as ProductDatabaseRow[];
}

export function listPublishedCompanyProducts(
  database: Database.Database,
  locale: CompanyProductLocale,
  options: { categorySlug?: string; featuredOnly?: boolean } = {},
): CompanyProductSummary[] {
  const rows = listProductRows(database, locale)
    .filter((row) => row.status === 'published')
    .filter((row) => row.category_status === 'published')
    .filter((row) => !options.categorySlug || row.category_slug === options.categorySlug)
    .filter((row) => !options.featuredOnly || row.featured === 1)
    .filter((row) => row.category_name_zh !== '')
    .sort((left, right) => left.sort_order - right.sort_order || left.name_zh.localeCompare(right.name_zh));

  return rows.map((row) => mapProductSummary(row, locale));
}

export function getPublishedCompanyProductDetail(
  database: Database.Database,
  locale: CompanyProductLocale,
  categorySlug: string,
  productSlug: string,
): CompanyProductDetail | undefined {
  const row = listProductRows(database, locale).find((product) =>
    product.status === 'published'
      && product.category_status === 'published'
      && product.category_slug === categorySlug
      && product.slug === productSlug
      && product.category_name_zh !== '',
  );
  return row ? mapProductDetail(row, locale) : undefined;
}

export function listAdminCompanyProductCatalog(database: Database.Database): CompanyProductAdminCatalogPayload {
  const categories = database.prepare(`
    SELECT categories.*, COUNT(products.id) AS product_count
    FROM product_categories AS categories
    LEFT JOIN products ON products.category_id = categories.id
    GROUP BY categories.id
    ORDER BY categories.sort_order ASC, categories.name_zh ASC
  `).all() as ProductCategoryDatabaseRow[];

  const products = listProductRows(database)
    .sort((left, right) => left.sort_order - right.sort_order || left.name_zh.localeCompare(right.name_zh));

  return {
    categories: categories.map(mapAdminCategory),
    products: products.map(mapAdminProduct),
  };
}

export function saveAdminCompanyProductCategory(
  database: Database.Database,
  values: Omit<CompanyProductAdminCategory, 'id' | 'productCount'>,
  id?: string,
): string {
  const now = new Date().toISOString();
  const categoryId = id || randomUUID();
  const { specTemplate, ...categoryValues } = values;
  database.prepare(`
    INSERT INTO product_categories (
      id, slug, name_zh, name_en, description_zh, description_en,
      cover_image, sort_order, status, spec_template_json, created_at, updated_at
    ) VALUES (
      @id, @slug, @nameZh, @nameEn, @descriptionZh, @descriptionEn,
      @coverImage, @sortOrder, @status, @specTemplateJson, @now, @now
    )
    ON CONFLICT(id) DO UPDATE SET
      slug = excluded.slug,
      name_zh = excluded.name_zh,
      name_en = excluded.name_en,
      description_zh = excluded.description_zh,
      description_en = excluded.description_en,
      cover_image = excluded.cover_image,
      sort_order = excluded.sort_order,
      status = excluded.status,
      spec_template_json = excluded.spec_template_json,
      updated_at = excluded.updated_at
  `).run({
    ...categoryValues,
    specTemplateJson: JSON.stringify(specTemplate || []),
    id: categoryId,
    now,
  });
  return categoryId;
}

export function deleteAdminCompanyProductCategory(database: Database.Database, id: string): void {
  const result = database.prepare('DELETE FROM product_categories WHERE id = ?').run(id);
  if (result.changes === 0) {
    throw createError({ statusCode: 404, statusMessage: 'Product category not found' });
  }
}

export function saveAdminCompanyProduct(
  database: Database.Database,
  values: Omit<CompanyProductAdminRecord, 'id' | 'categorySlug' | 'updatedAt'>,
  id?: string,
): string {
  const now = new Date().toISOString();
  const productId = id || randomUUID();
  const { specifications, images, featured, ...productValues } = values;
  database.prepare(`
    INSERT INTO products (
      id, category_id, slug, model_number, name_zh, name_en, summary_zh, summary_en,
      description_zh, description_en, usage_zh, usage_en, customization_zh,
      customization_en, specification_note_zh, specification_note_en,
      specifications_json, images_json, sort_order, featured, status,
      meta_title_zh, meta_title_en, meta_description_zh, meta_description_en,
      created_at, updated_at
    ) VALUES (
      @id, @categoryId, @slug, @modelNumber, @nameZh, @nameEn, @summaryZh, @summaryEn,
      @descriptionZh, @descriptionEn, @usageZh, @usageEn, @customizationZh,
      @customizationEn, @specificationNoteZh, @specificationNoteEn,
      @specificationsJson, @imagesJson, @sortOrder, @featured, @status,
      @metaTitleZh, @metaTitleEn, @metaDescriptionZh, @metaDescriptionEn, @now, @now
    )
    ON CONFLICT(id) DO UPDATE SET
      category_id = excluded.category_id,
      slug = excluded.slug,
      model_number = excluded.model_number,
      name_zh = excluded.name_zh,
      name_en = excluded.name_en,
      summary_zh = excluded.summary_zh,
      summary_en = excluded.summary_en,
      description_zh = excluded.description_zh,
      description_en = excluded.description_en,
      usage_zh = excluded.usage_zh,
      usage_en = excluded.usage_en,
      customization_zh = excluded.customization_zh,
      customization_en = excluded.customization_en,
      specification_note_zh = excluded.specification_note_zh,
      specification_note_en = excluded.specification_note_en,
      specifications_json = excluded.specifications_json,
      images_json = excluded.images_json,
      sort_order = excluded.sort_order,
      featured = excluded.featured,
      status = excluded.status,
      meta_title_zh = excluded.meta_title_zh,
      meta_title_en = excluded.meta_title_en,
      meta_description_zh = excluded.meta_description_zh,
      meta_description_en = excluded.meta_description_en,
      updated_at = excluded.updated_at
  `).run({
    ...productValues,
    id: productId,
    specificationsJson: JSON.stringify(specifications),
    imagesJson: JSON.stringify(images),
    featured: featured ? 1 : 0,
    now,
  });
  return productId;
}

export function deleteAdminCompanyProduct(database: Database.Database, id: string): void {
  const result = database.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (result.changes === 0) {
    throw createError({ statusCode: 404, statusMessage: 'Product not found' });
  }
}

function mapAdminDocument(row: CompanyDocumentDatabaseRow): CompanyWebsiteAdminDocument {
  return {
    id: row.id,
    slug: row.slug,
    titleZh: row.title_zh,
    titleEn: row.title_en,
    descriptionZh: row.description_zh,
    descriptionEn: row.description_en,
    categoryLabelZh: row.category_label_zh,
    categoryLabelEn: row.category_label_en,
    version: row.version,
    fileUrl: row.file_url,
    fileName: row.file_name,
    fileSize: row.file_size,
    sortOrder: row.sort_order,
    status: row.status as CompanyWebsiteAdminDocument['status'],
    updatedAt: row.updated_at,
  };
}

function mapPublicDocument(
  row: CompanyDocumentDatabaseRow,
  locale: CompanyProductLocale,
): CompanyWebsitePublicDocument {
  return {
    id: row.id,
    slug: row.slug,
    title: locale === 'en' ? (row.title_en || row.title_zh) : row.title_zh,
    description: locale === 'en' ? (row.description_en || row.description_zh) : row.description_zh,
    categoryLabel: locale === 'en' ? (row.category_label_en || row.category_label_zh) : row.category_label_zh,
    version: row.version,
    fileUrl: row.file_url,
    fileName: row.file_name,
    fileSize: row.file_size,
    updatedAt: row.updated_at,
  };
}

export function listPublishedCompanyWebsiteDocuments(
  database: Database.Database,
  locale: CompanyProductLocale,
): CompanyWebsitePublicDocument[] {
  const rows = database.prepare(`
    SELECT * FROM company_documents
    WHERE status = 'published' AND file_url <> ''
    ORDER BY sort_order ASC, updated_at DESC
  `).all() as CompanyDocumentDatabaseRow[];

  return rows.map((row) => mapPublicDocument(row, locale));
}

export function isPublishedCompanyWebsiteDocumentFileUrl(
  database: Database.Database,
  fileUrl: string,
): boolean {
  const row = database.prepare(`
    SELECT 1 AS found FROM company_documents
    WHERE file_url = ? AND status = 'published'
    LIMIT 1
  `).get(fileUrl) as { found: number } | undefined;

  return Boolean(row?.found);
}

export function listAdminCompanyWebsiteDocuments(
  database: Database.Database,
): CompanyWebsiteAdminDocument[] {
  const rows = database.prepare(`
    SELECT * FROM company_documents
    ORDER BY sort_order ASC, updated_at DESC
  `).all() as CompanyDocumentDatabaseRow[];

  return rows.map(mapAdminDocument);
}

export function saveAdminCompanyWebsiteDocument(
  database: Database.Database,
  values: Omit<CompanyWebsiteAdminDocument, 'id' | 'updatedAt'>,
  id?: string,
): string {
  const now = new Date().toISOString();
  const documentId = id || randomUUID();
  database.prepare(`
    INSERT INTO company_documents (
      id, slug, title_zh, title_en, description_zh, description_en,
      category_label_zh, category_label_en, version, file_url, file_name,
      file_size, sort_order, status, created_at, updated_at
    ) VALUES (
      @id, @slug, @titleZh, @titleEn, @descriptionZh, @descriptionEn,
      @categoryLabelZh, @categoryLabelEn, @version, @fileUrl, @fileName,
      @fileSize, @sortOrder, @status, @now, @now
    )
    ON CONFLICT(id) DO UPDATE SET
      slug = excluded.slug,
      title_zh = excluded.title_zh,
      title_en = excluded.title_en,
      description_zh = excluded.description_zh,
      description_en = excluded.description_en,
      category_label_zh = excluded.category_label_zh,
      category_label_en = excluded.category_label_en,
      version = excluded.version,
      file_url = excluded.file_url,
      file_name = excluded.file_name,
      file_size = excluded.file_size,
      sort_order = excluded.sort_order,
      status = excluded.status,
      updated_at = excluded.updated_at
  `).run({ ...values, id: documentId, now });
  return documentId;
}

export function deleteAdminCompanyWebsiteDocument(database: Database.Database, id: string): void {
  const result = database.prepare('DELETE FROM company_documents WHERE id = ?').run(id);
  if (result.changes === 0) {
    throw createError({ statusCode: 404, statusMessage: 'Document not found' });
  }
}

export function getCompanyWebsiteSiteSettings(
  database: Database.Database,
): CompanyWebsiteSiteSettings {
  const row = database.prepare(
    'SELECT value_json, updated_at FROM company_site_settings WHERE key = ?',
  ).get('contact_channels') as { value_json: string; updated_at: string } | undefined;

  if (!row) {
    return { ...DEFAULT_CONTACT_SITE_SETTINGS, updatedAt: '' };
  }

  try {
    const parsed = JSON.parse(row.value_json) as Partial<Omit<CompanyWebsiteSiteSettings, 'updatedAt'>>;
    return {
      ...DEFAULT_CONTACT_SITE_SETTINGS,
      ...parsed,
      updatedAt: row.updated_at || '',
    };
  } catch {
    return { ...DEFAULT_CONTACT_SITE_SETTINGS, updatedAt: row.updated_at || '' };
  }
}

export function saveCompanyWebsiteSiteSettings(
  database: Database.Database,
  values: Omit<CompanyWebsiteSiteSettings, 'updatedAt'>,
): CompanyWebsiteSiteSettings {
  const now = new Date().toISOString();
  database.prepare(`
    INSERT INTO company_site_settings (key, value_json, updated_at)
    VALUES ('contact_channels', @valueJson, @now)
    ON CONFLICT(key) DO UPDATE SET
      value_json = excluded.value_json,
      updated_at = excluded.updated_at
  `).run({
    valueJson: JSON.stringify(values),
    now,
  });
  return { ...values, updatedAt: now };
}

interface CompanyInquiryDatabaseRow {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  country: string;
  product_interest: string;
  message: string;
  locale: string;
  source_page: string;
  client_ip: string;
  status: string;
  admin_note: string;
  created_at: string;
  updated_at: string;
}

function mapCompanyInquiry(row: CompanyInquiryDatabaseRow) {
  return {
    id: row.id,
    name: row.name,
    company: row.company,
    email: row.email,
    phone: row.phone,
    country: row.country,
    productInterest: row.product_interest,
    message: row.message,
    locale: normalizeCompanyProductLocale(row.locale),
    sourcePage: row.source_page,
    clientIp: row.client_ip,
    status: row.status as 'new' | 'contacted' | 'archived',
    adminNote: row.admin_note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createCompanyWebsiteInquiry(
  database: Database.Database,
  values: {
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
  },
) {
  const id = randomUUID();
  const now = new Date().toISOString();
  database.prepare(`
    INSERT INTO company_inquiries (
      id, name, company, email, phone, country, product_interest,
      message, locale, source_page, client_ip, status, admin_note, created_at, updated_at
    ) VALUES (
      @id, @name, @company, @email, @phone, @country, @productInterest,
      @message, @locale, @sourcePage, @clientIp, 'new', '', @now, @now
    )
  `).run({ ...values, id, now });

  return { id, createdAt: now };
}

export function listAdminCompanyWebsiteInquiries(database: Database.Database) {
  const rows = database.prepare(`
    SELECT * FROM company_inquiries
    ORDER BY
      CASE status WHEN 'new' THEN 0 WHEN 'contacted' THEN 1 ELSE 2 END ASC,
      created_at DESC
  `).all() as CompanyInquiryDatabaseRow[];

  return rows.map(mapCompanyInquiry);
}

export function updateAdminCompanyWebsiteInquiry(
  database: Database.Database,
  id: string,
  values: { status: 'new' | 'contacted' | 'archived'; adminNote: string },
): void {
  const now = new Date().toISOString();
  const result = database.prepare(`
    UPDATE company_inquiries
    SET status = @status, admin_note = @adminNote, updated_at = @now
    WHERE id = @id
  `).run({ id, status: values.status, adminNote: values.adminNote, now });

  if (result.changes === 0) {
    throw createError({ statusCode: 404, statusMessage: 'Inquiry not found' });
  }
}

export function deleteAdminCompanyWebsiteInquiry(database: Database.Database, id: string): void {
  const result = database.prepare('DELETE FROM company_inquiries WHERE id = ?').run(id);
  if (result.changes === 0) {
    throw createError({ statusCode: 404, statusMessage: 'Inquiry not found' });
  }
}

function mapAdminPolicy(row: CompanyPolicyDatabaseRow): CompanyWebsiteAdminPolicy {
  return {
    id: row.id,
    slug: row.slug,
    titleZh: row.title_zh,
    titleEn: row.title_en,
    summaryZh: row.summary_zh,
    summaryEn: row.summary_en,
    contentZh: row.content_zh,
    contentEn: row.content_en,
    version: row.version,
    effectiveDate: row.effective_date,
    sortOrder: row.sort_order,
    status: row.status as CompanyWebsiteAdminPolicy['status'],
    updatedAt: row.updated_at,
  };
}

function mapPublicPolicy(
  row: CompanyPolicyDatabaseRow,
  locale: CompanyProductLocale,
): CompanyWebsitePublicPolicy {
  return {
    id: row.id,
    slug: row.slug,
    title: locale === 'en' ? (row.title_en || row.title_zh) : row.title_zh,
    summary: locale === 'en' ? (row.summary_en || row.summary_zh) : row.summary_zh,
    content: locale === 'en' ? (row.content_en || row.content_zh) : row.content_zh,
    version: row.version,
    effectiveDate: row.effective_date,
    updatedAt: row.updated_at,
  };
}

export function listPublishedCompanyWebsitePolicies(
  database: Database.Database,
  locale: CompanyProductLocale,
): CompanyWebsitePublicPolicy[] {
  const rows = database.prepare(`
    SELECT * FROM company_policies
    WHERE status = 'published'
    ORDER BY sort_order ASC, updated_at DESC
  `).all() as CompanyPolicyDatabaseRow[];

  return rows.map((row) => mapPublicPolicy(row, locale));
}

export function listAdminCompanyWebsitePolicies(
  database: Database.Database,
): CompanyWebsiteAdminPolicy[] {
  const rows = database.prepare(`
    SELECT * FROM company_policies
    ORDER BY sort_order ASC, updated_at DESC
  `).all() as CompanyPolicyDatabaseRow[];

  return rows.map(mapAdminPolicy);
}

export function saveAdminCompanyWebsitePolicy(
  database: Database.Database,
  values: Omit<CompanyWebsiteAdminPolicy, 'id' | 'updatedAt'>,
  id?: string,
): string {
  const now = new Date().toISOString();
  const policyId = id || randomUUID();
  database.prepare(`
    INSERT INTO company_policies (
      id, slug, title_zh, title_en, summary_zh, summary_en,
      content_zh, content_en, version, effective_date,
      sort_order, status, created_at, updated_at
    ) VALUES (
      @id, @slug, @titleZh, @titleEn, @summaryZh, @summaryEn,
      @contentZh, @contentEn, @version, @effectiveDate,
      @sortOrder, @status, @now, @now
    )
    ON CONFLICT(id) DO UPDATE SET
      slug = excluded.slug,
      title_zh = excluded.title_zh,
      title_en = excluded.title_en,
      summary_zh = excluded.summary_zh,
      summary_en = excluded.summary_en,
      content_zh = excluded.content_zh,
      content_en = excluded.content_en,
      version = excluded.version,
      effective_date = excluded.effective_date,
      sort_order = excluded.sort_order,
      status = excluded.status,
      updated_at = excluded.updated_at
  `).run({ ...values, id: policyId, now });
  return policyId;
}

export function deleteAdminCompanyWebsitePolicy(database: Database.Database, id: string): void {
  const result = database.prepare('DELETE FROM company_policies WHERE id = ?').run(id);
  if (result.changes === 0) {
    throw createError({ statusCode: 404, statusMessage: 'Policy not found' });
  }
}
