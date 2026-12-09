import { requireCompanyWebsiteAdminSession, validateCompanyWebsiteAdminMutationOrigin } from '../../../utils/company-website-admin-session';
import { validateCompanyWebsitePolicyInput } from '../../../utils/company-website-policy-validation';
import {
  deleteAdminCompanyWebsitePolicy,
  getCompanyProductDatabase,
  listAdminCompanyWebsitePolicies,
  saveAdminCompanyWebsitePolicy,
} from '../../../utils/company-website-product-database';

export default defineEventHandler(async (event) => {
  validateCompanyWebsiteAdminMutationOrigin(event);
  requireCompanyWebsiteAdminSession(event);
  const body = await readBody<Record<string, unknown>>(event);
  const operation = body?.operation;
  const id = typeof body?.id === 'string' ? body.id : '';
  const database = getCompanyProductDatabase(event);

  if (operation !== 'create' && operation !== 'update' && operation !== 'delete') {
    throw createError({ statusCode: 400, statusMessage: '请选择有效的政策文档操作类型' });
  }

  try {
    if (operation === 'delete') {
      if (!id) throw createError({ statusCode: 400, statusMessage: '缺少要删除的政策文档 ID' });
      deleteAdminCompanyWebsitePolicy(database, id);
    } else {
      const values = validateCompanyWebsitePolicyInput(body.values);
      if (operation === 'update') {
        const existing = database.prepare('SELECT slug, status FROM company_policies WHERE id = ?').get(id) as
          { slug: string; status: string } | undefined;
        if (!existing) {
          throw createError({ statusCode: 404, statusMessage: '未找到对应的政策文档' });
        }
        if (existing.status !== 'draft' && existing.slug !== values.slug) {
          throw createError({ statusCode: 409, statusMessage: '请先将状态设为草稿再修改 URL 标识' });
        }
      }
      saveAdminCompanyWebsitePolicy(database, values, operation === 'update' ? id : undefined);
    }
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error;
    const message = error instanceof Error ? error.message : '';
    if (message.includes('UNIQUE constraint failed')) {
      throw createError({ statusCode: 409, statusMessage: '该政策 URL 标识已被占用，请更换后重试' });
    }
    throw createError({ statusCode: 500, statusMessage: '保存政策文档失败，请稍后重试' });
  }

  return {
    policies: listAdminCompanyWebsitePolicies(database),
  };
});
