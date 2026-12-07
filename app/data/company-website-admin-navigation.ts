export const companyWebsiteAdminPages = {
  home: {
    name: 'admin',
    title: '后台首页',
    description: '管理官网产品、分类和后台账号。',
  },
  products: {
    name: 'admin-products',
    title: '产品资料',
    description: '管理官网展示的产品内容、型号规格和图片。',
  },
  categories: {
    name: 'admin-products-categories',
    title: '产品分类',
    description: '维护产品分类名称、中英文介绍和展示顺序。',
  },
  accounts: {
    name: 'admin-accounts',
    title: '账号与权限',
    description: '修改登录密码，并按角色管理后台账号。',
  },
} as const;

export const companyWebsiteAdminNavigationGroups = [
  { title: '内容管理', pages: [companyWebsiteAdminPages.products, companyWebsiteAdminPages.categories] },
  { title: '系统管理', pages: [companyWebsiteAdminPages.accounts] },
] as const;
