export interface InitialCompanyWebsitePolicyDefinition {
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
  status: 'published';
}

export const initialCompanyWebsitePolicies: InitialCompanyWebsitePolicyDefinition[] = [
  {
    slug: 'cookie-policy',
    titleZh: 'Cookie 政策',
    titleEn: 'Cookie Policy',
    summaryZh: '说明本网站仅使用的必要技术 Cookie、安全校验用途及浏览器控制方法。',
    summaryEn: 'Explains the essential technical and security cookies used on this website and how visitors can manage them in their browser.',
    version: 'v1.0',
    effectiveDate: '2026-12-10',
    sortOrder: 10,
    status: 'published',
    contentZh: [
      '## 1. 什么是 Cookie',
      'Cookie 是您访问网站时保存在浏览器中的小型文本文件，用于维持网站正常安全运行与基本页面偏好状态。',
      '## 2. 本网站如何使用 Cookie',
      '福建风展红复材科技有限公司官网以必要功能与访问安全为核心原则，不使用跨站广告画像或第三方营销追踪 Cookie。目前可能涉及的技术凭证包括：\n- 安全与会话类 Cookie：仅用于在您主动登录管理后台时校验管理员会话与请求来源，普通访客浏览前台页面不会写入后台会话 Cookie。\n- 基础基础设施防护凭证：当站点经由边缘安全节点（如 Cloudflare）提供 HTTPS 加密与恶意流量防御时，可能写入用于识别合法浏览请求的必要安全标识。',
      '## 3. 如何在浏览器中管理 Cookie',
      '您可在 Chrome、Edge、Safari 或 Firefox 等浏览器设置中查看、清理或禁用 Cookie。若禁用全部严格必要或安全防护 Cookie，部分后台管理或人机安全校验功能可能受到影响，但不影响您正常查看公开产品资料。',
      '## 4. 政策更新与联系我们',
      '如未来因功能升级需要新增非必要 Cookie，我们将同步更新本页面并明示用途。如有疑问，请通过官网“联系工厂”渠道与我们沟通。',
    ].join('\n\n'),
    contentEn: [
      '## 1. What Are Cookies',
      'Cookies are small text files stored in your browser when you visit a website. They help keep essential site functions working reliably and protect web services against automated abuse.',
      '## 2. How We Use Cookies',
      'Fujian Fengzhanhong Composite Materials Technology Co., Ltd. follows a strict minimal-cookie practice and does not deploy cross-site advertising or third-party behavioral tracking cookies. The categories potentially used include:\n- Strictly Necessary Session Cookies: Used only when authorized staff sign in to the website administration console. Regular public visitors do not receive admin session cookies.\n- Infrastructure Security Tokens: When delivered over HTTPS and edge protection (such as Cloudflare), essential security tokens may be issued to verify legitimate traffic and defend against automated attacks.',
      '## 3. Managing Cookies in Your Browser',
      'You can inspect, delete, or block cookies anytime through your browser settings (Chrome, Edge, Safari, Firefox, etc.). Blocking strictly necessary security cookies may affect edge security checks or admin sign-in, while public catalog browsing remains accessible.',
      '## 4. Updates & Contact',
      'If we introduce additional categories of cookies in the future, we will update this Cookie Policy accordingly. For any questions, please reach out via the Contact page on our website.',
    ].join('\n\n'),
  },
  {
    slug: 'privacy-policy',
    titleZh: '隐私政策',
    titleEn: 'Privacy Policy',
    summaryZh: '说明官网在线询盘表单收集的联系信息用途、保密保护期限与权利行使方式。',
    summaryEn: 'Describes how inquiry contact details submitted on our website are used, protected, and how you can request updates or deletion.',
    version: 'v1.0',
    effectiveDate: '2026-12-10',
    sortOrder: 20,
    status: 'published',
    contentZh: [
      '## 1. 适用范围与数据控制方',
      '本隐私政策适用于福建风展红复材科技有限公司（以下简称“风展红复材”或“我们”）官方网站及相关在线询盘服务，旨在说明我们如何处理您在咨询产品与 OEM / ODM 合作时主动提供的信息。',
      '## 2. 我们收集的信息及用途',
      '当您通过“联系工厂 / 在线询盘”表单提交合作意向时，我们会收集您主动填写的称呼、公司/品牌名称、联系电话/微信/WhatsApp、电子邮箱、国家/地区、意向产品型号及合作需求说明，并在服务端记录必要的提交来源页与防刷访问日志。\n- 这些信息仅用于由风展红复材商务与工程团队回复您的选型咨询、打样评估及报价对接。\n- 我们不会将您的联系信息出售、出租或共享给无关的第三方营销机构。',
      '## 3. 信息安全与保存期限',
      '您的询盘资料存储于受访问权限控制的企业后台系统中，全站采用 HTTPS 加密传输，并对高频接口实施限流与安全审计保护。我们仅在业务对接与合规存档所需的合理期限内保留相关记录。',
      '## 4. 您的权利与联系方式',
      '您有权随时联系我们查询、更正或要求删除您之前提交的询盘联系信息。如需行使上述权利，请通过本网站公布的工厂官方电话、微信或电子邮箱与我们联系，我们将在核实身份后及时处理。',
    ].join('\n\n'),
    contentEn: [
      '## 1. Scope & Data Controller',
      'This Privacy Policy applies to the official website and online inquiry services operated by Fujian Fengzhanhong Composite Materials Technology Co., Ltd. ("Fengzhanhong", "we").',
      '## 2. Information We Collect and Purpose',
      'When you submit an inquiry through our Contact / Online Inquiry form, we collect the details you voluntarily provide—such as your name, company or brand name, phone/WeChat/WhatsApp, email address, country/region, product interest, and project requirements—along with essential security/anti-abuse request logs.\n- We use this information solely to respond to product inquiries, sample requests, technical evaluations, and OEM/ODM quotations.\n- We never sell, rent, or trade your business contact details to unrelated third parties.',
      '## 3. Data Security & Retention',
      'Submitted inquiries are transmitted over HTTPS encryption and stored in role-restricted backend systems protected by rate limiting and origin verification. We retain inquiry records only as long as reasonably necessary for business communication and compliance.',
      '## 4. Your Rights & Contact',
      'You may request access to, correction of, or deletion of your inquiry information at any time by contacting us via our official email, phone, or WeChat listed on the website.',
    ].join('\n\n'),
  },
  {
    slug: 'terms-of-use',
    titleZh: '使用条款与技术声明',
    titleEn: 'Terms & Technical Notice',
    summaryZh: '明确官网技术参数、CAD 截面图与 PDF 图册的版权归属及 B2B 选型交付基准。',
    summaryEn: 'Outlines intellectual property rights for product specifications, CAD profiles, and PDF catalogs, as well as engineering confirmation standards.',
    version: 'v1.0',
    effectiveDate: '2026-12-10',
    sortOrder: 30,
    status: 'published',
    contentZh: [
      '## 1. 知识产权声明',
      '本网站展示的品牌标识（风展红科技）、碳纤维轮圈 CAD 截面图、产品摄影、技术参数表、PDF 产品图册及页面文案的知识产权均归福建风展红复材科技有限公司及其合法授权方所有。未经书面授权，任何单位或个人不得用于恶意复制、镜像抓取或商业转售。',
      '## 2. 参数与图册参考说明',
      '网站公开列示的车圈框高、内外宽、ERD、重量区间及表面工艺等内容均基于标准实验室测量与典型批次整理。\n- 因碳纤维复合材料成型工艺、客户定制孔数、贴花或轻量化铺层版本不同，实际成品公差与外观以双方签署的项目规格书及确认样件图纸为准。\n- 严禁利用自动化爬虫程序高频恶意抓取本站产品资料与 PDF 文档，系统已启用接口访问频控保护。',
      '## 3. 合作与交付约定',
      '通过官网获取的报价与交期属于初步评估信息，正式大货生产、质量检验标准及售后条款以双方签订的正式采购合同或 OEM / ODM 协议约定为准。',
    ].join('\n\n'),
    contentEn: [
      '## 1. Intellectual Property',
      'All trademarks, Fengzhanhong brand marks, carbon rim CAD cross-section drawings, product photography, specification tables, downloadable PDF catalogs, and editorial content on this site belong to Fujian Fengzhanhong Composite Materials Technology Co., Ltd. Unauthorized scraping, mirroring, or commercial redistribution is prohibited.',
      '## 2. Technical Specifications & Reference Notice',
      'Rim depths, inner/outer widths, ERD figures, weight ranges, and finish options published online represent standard reference configurations.\n- Final tolerances, layup schedules, spoke drilling counts, and surface aesthetics for OEM / ODM orders are governed strictly by signed engineering drawings and approved pre-production samples.\n- Automated scraping or abusive bulk requests against product and PDF download endpoints are prohibited and subject to rate limiting.',
      '## 3. Commercial Agreements',
      'Online product information does not constitute a binding commercial offer. Final pricing, lead times, inspection standards, and warranty terms are subject to formal purchase contracts or OEM / ODM agreements executed by both parties.',
    ].join('\n\n'),
  },
];
