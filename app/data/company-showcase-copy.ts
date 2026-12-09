import type { CompanyWebsitePublicLocale, CompanyWebsitePublicMainPage } from '#shared/company-website-public-route-paths';

export type CompanyShowcaseLocale = CompanyWebsitePublicLocale;

interface NavigationItem {
  id: CompanyWebsitePublicMainPage;
  label: string;
}


interface CompanyWebsiteFeature {
  number: string;
  title: string;
  description: string;
}

export interface CompanyWebsiteCopy {
  htmlLanguage: string;
  documentTitle: string;
  pageDescription: string;
  languageSwitchLabel: string;
  navigationLabel: string;
  openNavigationLabel: string;
  closeNavigationLabel: string;
  navigation: NavigationItem[];
  hero: {
    eyebrow: string;
    title: string;
    offer: string;
    description: string;
    productsLabel: string;
    capabilitiesLabel: string;
  };
  metrics: Array<{ value: string; label: string }>;
  company: {
    eyebrow: string;
    title: string;
    paragraphs: string[];
    factoryImageAlt: string;
    factoryCaption: string;
    foundedLabel: string;
  };
  productSection: {
    eyebrow: string;
    title: string;
    description: string;
  };
  manufacturing: {
    eyebrow: string;
    title: string;
    description: string;
    photoAlt: string;
    qualityTitle: string;
    qualityDescription: string;
    features: CompanyWebsiteFeature[];
  };
  customization: {
    eyebrow: string;
    title: string;
    description: string;
    processTitle: string;
    steps: string[];
    supportedOptions: string[];
  };
  contact: {
    eyebrow: string;
    title: string;
    description: string;
    companyName: string;
    addressLabel: string;
    address: string;
    mapLabel: string;
    mapQuery: string;
  };
  footer: {
    companySummary: string;
    copyright: string;
    backToTopLabel: string;
  };
}

const companyWebsiteCopy: Record<CompanyShowcaseLocale, CompanyWebsiteCopy> = {
  'zh-CN': {
    htmlLanguage: 'zh-CN',
    documentTitle: '福建风展红复材科技有限公司 | 碳纤维复合材料制造',
    pageDescription:
      '风展红复材专注于碳纤维自行车轮圈与匹克球拍的研发制造，为品牌客户提供产品开发与 OEM / ODM 配套服务。',
    languageSwitchLabel: 'English',
    navigationLabel: '主导航',
    openNavigationLabel: '展开导航菜单',
    closeNavigationLabel: '收起导航菜单',
    navigation: [
      { id: 'home', label: '首页' },
      { id: 'company', label: '公司介绍' },
      { id: 'products', label: '产品矩阵' },
      { id: 'downloads', label: '资料下载' },
      { id: 'manufacturing', label: '制造能力' },
      { id: 'customization', label: '定制服务' },
      { id: 'contact', label: '联系工厂' },
    ],
    hero: {
      eyebrow: 'FENGZHANHONG  /  COMPOSITE MATERIALS',
      title: '风展红复材',
      offer: '碳纤维车圈与匹克球拍制造',
      description:
        '围绕材料、结构与成型工艺，为品牌客户提供稳定、灵活的碳纤维产品开发与生产配套。',
      productsLabel: '查看产品矩阵',
      capabilitiesLabel: '了解制造能力',
    },
    metrics: [
      { value: '2024', label: '公司成立' },
      { value: '100+', label: '生产团队成员' },
      { value: '6,000㎡', label: '现有厂房面积' },
      { value: '700+', label: '车圈日产量' },
    ],
    company: {
      eyebrow: 'ABOUT FENGZHANHONG',
      title: '从材料研发，到产品制造',
      paragraphs: [
        '福建风展红复材科技有限公司成立于 2024 年，位于福建省三明市宁化县。公司以碳纤维复合材料为核心，建设自行车车圈与匹克球拍产品线。',
        '从材料开发、结构设计到产品生产，风展红面向品牌客户提供产品定制、试样开发与批量制造服务。',
      ],
      factoryImageAlt: '福建风展红复材科技有限公司现有生产厂房',
      factoryCaption: '福建省三明市宁化县生产基地',
      foundedLabel: '成立于 2024 年',
    },
    productSection: {
      eyebrow: 'PRODUCTS & APPLICATIONS',
      title: '服务不同场景的碳纤维产品',
      description:
        '围绕骑行与匹克球运动场景，提供可选规格、表面处理与品牌标识定制。画册图片为产品示例，具体配置以项目确认为准。',
    },
    manufacturing: {
      eyebrow: 'MANUFACTURING & QUALITY',
      title: '把制造过程落实到每一道工序',
      description:
        '目前车圈一期建成两条生产线，工厂配有材料、成型、加工与涂装等车间，并设研发及产品检验区域。',
      photoAlt: '生产人员进行碳纤维产品的工序作业',
      qualityTitle: '过程可控，成品逐件检查',
      qualityDescription:
        '围绕订单规格组织生产，并对成品外观、重量等项目进行检查，确保出厂产品符合确认的要求。',
      features: [
        {
          number: '01',
          title: '材料与结构',
          description: '结合产品用途规划碳布铺层、补强位置与内芯结构。',
        },
        {
          number: '02',
          title: '成型与加工',
          description: '覆盖铺料、模具成型、数控加工、精细处理与表面涂装。',
        },
        {
          number: '03',
          title: '检验与交付',
          description: '依据确认的产品标准检查成品，完成包装并安排批量交付。',
        },
      ],
    },
    customization: {
      eyebrow: 'OEM / ODM PARTNERSHIP',
      title: '从一张需求图，走向稳定量产',
      description:
        '支持既有产品规格调整，也可围绕新项目协同开发。样品、规格与检验要求确认后，再安排试产及批量生产。',
      processTitle: '合作流程',
      steps: ['需求沟通', '方案与规格确认', '样品制作与测试', '小批试产', '批量生产与交付'],
      supportedOptions: [
        '车圈框高、内宽与辐条孔位',
        '产品重量版本与表面处理',
        '颜色、贴花及品牌标识',
        '匹克球拍尺寸、内芯与外观',
      ],
    },
    contact: {
      eyebrow: 'CONTACT THE FACTORY',
      title: '开始一项产品合作',
      description:
        '欢迎品牌客户围绕产品规格、样品开发与批量配套联系风展红复材。',
      companyName: '福建风展红复材科技有限公司',
      addressLabel: '工厂地址',
      address: '福建省三明市宁化县城南工业区华侨智能智造产业园',
      mapLabel: '在地图中查看',
      mapQuery: '福建省三明市宁化县城南工业区华侨智能智造产业园',
    },
    footer: {
      companySummary: '碳纤维自行车轮圈与匹克球拍研发制造',
      copyright: '保留所有权利',
      backToTopLabel: '返回页面顶部',
    },
  },
  en: {
    htmlLanguage: 'en',
    documentTitle: 'Fujian Fengzhanhong Composites | Carbon Fiber Manufacturing',
    pageDescription:
      'Fengzhanhong develops and manufactures carbon fiber bicycle rims and pickleball paddles, with product development and OEM / ODM support for brands.',
    languageSwitchLabel: '中文',
    navigationLabel: 'Main navigation',
    openNavigationLabel: 'Open navigation menu',
    closeNavigationLabel: 'Close navigation menu',
    navigation: [
      { id: 'home', label: 'Home' },
      { id: 'company', label: 'Company' },
      { id: 'products', label: 'Products' },
      { id: 'downloads', label: 'Downloads' },
      { id: 'manufacturing', label: 'Manufacturing' },
      { id: 'customization', label: 'OEM / ODM' },
      { id: 'contact', label: 'Contact' },
    ],
    hero: {
      eyebrow: 'FENGZHANHONG  /  COMPOSITE MATERIALS',
      title: 'Fengzhanhong Composites',
      offer: 'Carbon fiber wheels & pickleball paddles',
      description:
        'Product development and manufacturing support for brands, from material and structure planning through production.',
      productsLabel: 'Explore products',
      capabilitiesLabel: 'Our capabilities',
    },
    metrics: [
      { value: '2024', label: 'Company founded' },
      { value: '100+', label: 'Production team members' },
      { value: '6,000 m²', label: 'Current factory area' },
      { value: '700+', label: 'Rims produced per day' },
    ],
    company: {
      eyebrow: 'ABOUT FENGZHANHONG',
      title: 'From material development to finished products',
      paragraphs: [
        'Founded in 2024, Fujian Fengzhanhong Composite Materials Technology Co., Ltd. is based in Ninghua County, Sanming, Fujian. The company focuses on carbon fiber composites for bicycle rims and pickleball paddles.',
        'From material development and structural design to production, Fengzhanhong supports brands with customization, sample development and volume manufacturing.',
      ],
      factoryImageAlt: 'Fujian Fengzhanhong Composites current manufacturing facility',
      factoryCaption: 'Manufacturing site in Ninghua County, Fujian',
      foundedLabel: 'Founded in 2024',
    },
    productSection: {
      eyebrow: 'PRODUCTS & APPLICATIONS',
      title: 'Carbon fiber products for different applications',
      description:
        'Products are developed for cycling and pickleball. Sizes, finishes and brand details can be specified for each project. Images are product examples; final specifications are confirmed per project.',
    },
    manufacturing: {
      eyebrow: 'MANUFACTURING & QUALITY',
      title: 'Consistency through every production step',
      description:
        'The first rim production phase has two lines. The facility includes material preparation, molding, machining and finishing areas, alongside product development and inspection.',
      photoAlt: 'Production staff carrying out a carbon composite manufacturing process',
      qualityTitle: 'Controlled processes, piece-by-piece inspection',
      qualityDescription:
        'Production follows confirmed order specifications. Finished products are checked for items including appearance and weight before shipment.',
      features: [
        {
          number: '01',
          title: 'Materials & structure',
          description: 'Plan carbon layups, reinforcements and core structures for each application.',
        },
        {
          number: '02',
          title: 'Molding & finishing',
          description: 'From material layup and molding to CNC machining, finishing and surface coating.',
        },
        {
          number: '03',
          title: 'Inspection & delivery',
          description: 'Inspect finished products against agreed specifications, then prepare volume orders for delivery.',
        },
      ],
    },
    customization: {
      eyebrow: 'OEM / ODM PARTNERSHIP',
      title: 'From a product brief to repeatable production',
      description:
        'We support adjustments to existing products and collaborative development for new projects. Samples, specifications and inspection criteria are confirmed before pilot and volume production.',
      processTitle: 'Project stages',
      steps: ['Discuss requirements', 'Confirm design & specifications', 'Make and test samples', 'Pilot production', 'Volume production & delivery'],
      supportedOptions: [
        'Rim depth, inner width and spoke drilling',
        'Weight options and surface finishes',
        'Colors, decals and brand marks',
        'Paddle size, core and appearance',
      ],
    },
    contact: {
      eyebrow: 'CONTACT THE FACTORY',
      title: 'Start a product conversation',
      description:
        'Brand partners are welcome to contact Fengzhanhong about product specifications, sample development and manufacturing programs.',
      companyName: 'Fujian Fengzhanhong Composite Materials Technology Co., Ltd.',
      addressLabel: 'Factory address',
      address: 'Huaqiao Intelligent Manufacturing Park, Chengnan Industrial Zone, Ninghua County, Sanming, Fujian, China',
      mapLabel: 'View on map',
      mapQuery: 'Huaqiao Intelligent Manufacturing Park, Chengnan Industrial Zone, Ninghua County, Sanming, Fujian, China',
    },
    footer: {
      companySummary: 'Carbon fiber bicycle rims and pickleball paddle manufacturing',
      copyright: 'All rights reserved',
      backToTopLabel: 'Back to top',
    },
  },
};

export function getCompanyWebsiteCopy(
  locale: CompanyShowcaseLocale,
): CompanyWebsiteCopy {
  return companyWebsiteCopy[locale];
}
