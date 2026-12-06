export function validateCompanyWebsiteAdminAccountUsername(value: unknown): string {
  if (typeof value !== 'string') {
    throw createError({ statusCode: 400, statusMessage: '请输入管理员账号' });
  }

  const username = value.trim();
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{2,63}$/.test(username)) {
    throw createError({
      statusCode: 400,
      statusMessage: '账号需为 3 至 64 位，仅支持英文字母、数字、点、横线和下划线',
    });
  }
  return username;
}

export function validateCompanyWebsiteAdminAccountRole(value: unknown): 'owner' | 'admin' {
  if (value === 'owner' || value === 'admin') return value;
  throw createError({ statusCode: 400, statusMessage: '请选择有效的后台角色' });
}

export function validateCompanyWebsiteAdminAccountStatus(value: unknown): 'active' | 'disabled' {
  if (value === 'active' || value === 'disabled') return value;
  throw createError({ statusCode: 400, statusMessage: '请选择有效的账号状态' });
}
