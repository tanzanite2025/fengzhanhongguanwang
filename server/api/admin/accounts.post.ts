import {
  countActiveCompanyWebsiteAdminOwners,
  createCompanyWebsiteAdminAccount,
  deleteCompanyWebsiteAdminAccount,
  getCompanyWebsiteAdminAccountById,
  listCompanyWebsiteAdminAccounts,
  updateCompanyWebsiteAdminAccount,
} from '../../utils/company-website-admin-account-database';
import {
  validateCompanyWebsiteAdminAccountRole,
  validateCompanyWebsiteAdminAccountStatus,
  validateCompanyWebsiteAdminAccountUsername,
} from '../../utils/company-website-admin-account-input-validation';
import {
  hashCompanyWebsiteAdminPassword,
  validateCompanyWebsiteAdminPassword,
} from '../../utils/company-website-admin-password';
import {
  requireCompanyWebsiteAdminSession,
  validateCompanyWebsiteAdminMutationOrigin,
} from '../../utils/company-website-admin-session';
import { getCompanyProductDatabase } from '../../utils/company-website-product-database';

export default defineEventHandler(async (event) => {
  validateCompanyWebsiteAdminMutationOrigin(event);
  const session = requireCompanyWebsiteAdminSession(event);
  if (session.role !== 'owner') {
    throw createError({ statusCode: 403, statusMessage: '只有系统负责人可以管理其他后台账号' });
  }

  const body = await readBody<Record<string, unknown>>(event);
  const database = getCompanyProductDatabase(event);

  try {
    if (body?.operation === 'create') {
      const username = validateCompanyWebsiteAdminAccountUsername(body.values && (body.values as Record<string, unknown>).username);
      const password = validateCompanyWebsiteAdminPassword(body.values && (body.values as Record<string, unknown>).password);
      const roleValue = body.values && (body.values as Record<string, unknown>).role;
      const role = roleValue === undefined ? 'admin' : validateCompanyWebsiteAdminAccountRole(roleValue);
      const passwordHash = await hashCompanyWebsiteAdminPassword(password);
      createCompanyWebsiteAdminAccount(database, { username, passwordHash, role });
      return { accounts: listCompanyWebsiteAdminAccounts(database) };
    }

    if (body?.operation === 'delete' && typeof body.id === 'string' && body.id) {
      if (body.id === session.id) {
        throw createError({ statusCode: 409, statusMessage: '不能删除当前正在使用的账号' });
      }
      const deleteAccountAndPreserveActiveOwner = database.transaction(() => {
        const existingAccount = getCompanyWebsiteAdminAccountById(database, body.id as string);
        if (!existingAccount) {
          throw createError({ statusCode: 404, statusMessage: '后台账号不存在' });
        }
        deleteCompanyWebsiteAdminAccount(database, body.id as string);
        if (countActiveCompanyWebsiteAdminOwners(database) === 0) {
          throw createError({ statusCode: 409, statusMessage: '至少需要保留一个可用的系统负责人账号' });
        }
      });
      deleteAccountAndPreserveActiveOwner();
      return { accounts: listCompanyWebsiteAdminAccounts(database) };
    }

    if (body?.operation !== 'update' || typeof body.id !== 'string' || !body.id) {
      throw createError({ statusCode: 400, statusMessage: '请选择有效的账号管理操作' });
    }

    const existingAccount = getCompanyWebsiteAdminAccountById(database, body.id);
    if (!existingAccount) {
      throw createError({ statusCode: 404, statusMessage: '后台账号不存在' });
    }

    const values = body.values && typeof body.values === 'object' && !Array.isArray(body.values)
      ? body.values as Record<string, unknown>
      : {};
    const changes: {
      username?: string;
      passwordHash?: string;
      role?: 'owner' | 'admin';
      status?: 'active' | 'disabled';
    } = {};

    if (values.username !== undefined) {
      changes.username = validateCompanyWebsiteAdminAccountUsername(values.username);
    }
    if (values.role !== undefined) {
      changes.role = validateCompanyWebsiteAdminAccountRole(values.role);
    }
    if (values.status !== undefined) {
      changes.status = validateCompanyWebsiteAdminAccountStatus(values.status);
    }
    if (values.password !== undefined && values.password !== '') {
      changes.passwordHash = await hashCompanyWebsiteAdminPassword(
        validateCompanyWebsiteAdminPassword(values.password),
      );
    }
    if (Object.keys(changes).length === 0) {
      throw createError({ statusCode: 400, statusMessage: '没有需要保存的账号修改' });
    }
    if (body.id === session.id && changes.status === 'disabled') {
      throw createError({ statusCode: 409, statusMessage: '不能停用当前正在使用的账号' });
    }
    if (body.id === session.id && changes.role && changes.role !== session.role) {
      throw createError({ statusCode: 409, statusMessage: '不能通过账号管理修改当前账号角色' });
    }

    const updateAccountAndPreserveActiveOwner = database.transaction(() => {
      const updatedAccount = updateCompanyWebsiteAdminAccount(database, body.id as string, changes);
      if (!updatedAccount) {
        throw createError({ statusCode: 404, statusMessage: '后台账号不存在' });
      }
      if (countActiveCompanyWebsiteAdminOwners(database) === 0) {
        throw createError({ statusCode: 409, statusMessage: '至少需要保留一个可用的系统负责人账号' });
      }
    });
    updateAccountAndPreserveActiveOwner();

    if (body.id === session.id
      && changes.role
      && changes.role !== session.role) {
      return { accounts: listCompanyWebsiteAdminAccounts(database), currentRoleChanged: true };
    }
    return { accounts: listCompanyWebsiteAdminAccounts(database), currentRoleChanged: false };
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error;
    const message = error instanceof Error ? error.message : '';
    if (message.includes('UNIQUE constraint failed')) {
      throw createError({ statusCode: 409, statusMessage: '这个账号名称已被使用' });
    }
    throw createError({ statusCode: 500, statusMessage: '无法保存后台账号' });
  }
});
