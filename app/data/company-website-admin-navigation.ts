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
  downloads: {
    name: 'admin-downloads',
    title: '资料下载',
    description: '上传并管理官网公开下载的 PDF 产品图册与技术手册。',
  },
  inquiries: {
    name: 'admin-inquiries',
    title: '客户询盘',
    description: '查看官网联系弹窗提交的客户留言、咨询型号与跟进进度。',
  },
  policies: {
    name: 'admin-policies',
    title: '政策法规',
    description: '集中编辑 Cookie 政策、隐私政策及官网使用条款等合规文档。',
  },
  settings: {
    name: 'admin-settings',
    title: '联系与社交',
    description: '配置联系电话、微信二维码及各社交平台图标展示。',
  },
  accounts: {
    name: 'admin-accounts',
    title: '账号与权限',
    description: '修改登录密码，并按角色管理后台账号。',
  },
} as const;

export const companyWebsiteAdminNavigationGroups = [
  {
    title: '内容管理',
    pages: [
      companyWebsiteAdminPages.products,
      companyWebsiteAdminPages.categories,
      companyWebsiteAdminPages.downloads,
      companyWebsiteAdminPages.inquiries,
      companyWebsiteAdminPages.policies,
      companyWebsiteAdminPages.settings,
    ],
  },
  { title: '系统管理', pages: [companyWebsiteAdminPages.accounts] },
] as const;
