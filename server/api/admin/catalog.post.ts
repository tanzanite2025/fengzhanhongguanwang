import {
  deleteAdminCompanyProduct,
  deleteAdminCompanyProductCategory,
  getCompanyProductDatabase,
  listAdminCompanyProductCatalog,
  saveAdminCompanyProduct,
  saveAdminCompanyProductCategory,
} from '../../utils/company-website-product-database';
import { requireCompanyWebsiteAdminSession, validateCompanyWebsiteAdminMutationOrigin } from '../../utils/company-website-admin-session';
import {
  validateCompanyProductCategoryInput,
  validateCompanyProductInput,
} from '../../utils/company-website-product-input-validation';
import { removeExpiredUnreferencedCompanyProductImages } from '../../utils/company-website-product-image-storage';

export default defineEventHandler(async (event) => {
  validateCompanyWebsiteAdminMutationOrigin(event);
  requireCompanyWebsiteAdminSession(event);
  const body = await readBody<Record<string, unknown>>(event);
  const entity = body?.entity;
  const operation = body?.operation;
  const id = typeof body?.id === 'string' ? body.id : '';
  const database = getCompanyProductDatabase(event);

  if ((entity !== 'category' && entity !== 'product')
    || (operation !== 'create' && operation !== 'update' && operation !== 'delete')) {
    throw createError({ statusCode: 400, statusMessage: 'Choose a valid category or product action' });
  }

  try {
    if (operation === 'delete') {
      if (!id) throw createError({ statusCode: 400, statusMessage: 'A record ID is required' });
      if (entity === 'category') deleteAdminCompanyProductCategory(database, id);
      else deleteAdminCompanyProduct(database, id);
    } else if (entity === 'category') {
      const values = validateCompanyProductCategoryInput(body.values);
      if (operation === 'update') {
        const existingCategory = database.prepare('SELECT slug, status FROM product_categories WHERE id = ?').get(id) as
          { slug: string; status: string } | undefined;
        if (!existingCategory) {
          throw createError({ statusCode: 404, statusMessage: 'Product category not found' });
        }
        if (existingCategory.status !== 'draft' && existingCategory.slug !== values.slug) {
          throw createError({ statusCode: 409, statusMessage: 'Change a category URL name while its status is draft' });
        }
      }
      saveAdminCompanyProductCategory(database, values, operation === 'update' ? id : undefined);
    } else {
      const values = validateCompanyProductInput(body.values);
      if (!database.prepare('SELECT 1 FROM product_categories WHERE id = ?').get(values.categoryId)) {
        throw createError({ statusCode: 400, statusMessage: 'Choose an existing product category' });
      }
      if (operation === 'update') {
        const existingProduct = database.prepare('SELECT slug, status FROM products WHERE id = ?').get(id) as
          { slug: string; status: string } | undefined;
        if (!existingProduct) {
          throw createError({ statusCode: 404, statusMessage: 'Product not found' });
        }
        if (existingProduct.status !== 'draft' && existingProduct.slug !== values.slug) {
          throw createError({ statusCode: 409, statusMessage: 'Change a product URL name while its status is draft' });
        }
      }
      saveAdminCompanyProduct(database, values, operation === 'update' ? id : undefined);
    }
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error;
    const message = error instanceof Error ? error.message : '';
    if (message.includes('UNIQUE constraint failed')) {
      throw createError({ statusCode: 409, statusMessage: 'That URL name is already in use' });
    }
    if (message.includes('FOREIGN KEY constraint failed')) {
      throw createError({ statusCode: 409, statusMessage: 'Move or remove the category products before deleting it' });
    }
    throw createError({ statusCode: 500, statusMessage: 'Could not save product information' });
  }

  const uploadDirectory = String(useRuntimeConfig(event).productUploadDirectory || '.data/company-product-images');
  await removeExpiredUnreferencedCompanyProductImages(database, uploadDirectory);
  return listAdminCompanyProductCatalog(database);
});
