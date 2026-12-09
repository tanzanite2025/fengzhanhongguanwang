import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
import Database from 'better-sqlite3';

const execFileAsync = promisify(execFile);

const DEFAULT_DB_PATH = process.env.NUXT_PRODUCT_DATABASE_PATH || '.data/company-website-products.sqlite';
const DEFAULT_UPLOAD_DIR = process.env.NUXT_PRODUCT_UPLOAD_DIRECTORY || '.data/company-product-images';
const DEFAULT_OUTPUT_DIR = 'output/catalogs';

const COMPANY_PROFILE = {
  zhName: '福建风展红复材科技有限公司',
  enName: 'Fujian Fengzhanhong Composite Materials Technology Co., Ltd.',
  website: 'https://fengzhanhong.com',
  addressZh: '福建省三明市宁化县城南工业区华侨智能智造产业园',
  addressEn: 'Huaqiao Intelligent Manufacturing Park, Chengnan Industrial Zone, Ninghua County, Sanming, Fujian, China',
};

const LOCALE_COPY = {
  'zh-CN': {
    htmlLang: 'zh-CN',
    docTitle: '福建风展红复材科技有限公司 - 2026 碳纤维车圈产品图册',
    companyName: COMPANY_PROFILE.zhName,
    companySubName: COMPANY_PROFILE.enName,
    address: COMPANY_PROFILE.addressZh,
    editionTag: 'PRODUCT CATALOG · 2026',
    editionSub: (count) => `CARBON FIBER RIMS (${count} MODELS)`,
    coverEyebrow: 'FENGZHANHONG / COMPOSITE MATERIALS',
    coverTitle: '碳纤维自行车车圈<br>产品目录与截面规格手册',
    coverSubtitle: 'Carbon Fiber Bicycle Rim Series · CAD Cross-Section & Engineering Specifications',
    coverLead:
      '覆盖公路碟刹（R 系列 / 波浪圈 / 20 寸 451 小轮径）、山地越野（M30CB 系列）、铁三计时（R88 / T003 封闭轮）与 Gravel 砾石（G24）全场景模具矩阵，支持结构定制与 OEM / ODM 批量配套。',
    metrics: [
      { value: '2024', label: '公司成立 / Founded' },
      { value: '100+', label: '生产团队 / Team' },
      { value: '6,000㎡', label: '厂房面积 / Facility' },
      { value: '700+', label: '车圈日产 / Daily Output' },
    ],
    siteEyebrow: 'MANUFACTURING SITE',
    siteCaption: '一期 2 条车圈产线 · 成型 / CNC / 检验',
    contactEyebrow: 'CORPORATE CONTACT · 工厂与业务联络',
    phoneLabel: '联系电话 / 微信',
    emailLabel: '联系邮箱',
    websiteLabel: '官方网站',
    addressLabel: '工厂地址',
    qrCaption: '微信扫码对接选型与报价',
    issueLabel: '发行版本',
    sectionMatrixTag: '01 · 型号规格总览',
    sectionDetailTag: '02 · 截面与规格详情',
    footerContactPrefix: 'Tel / 微信',
    matrixEyebrow: 'MODEL MATRIX OVERVIEW',
    matrixTitle: (count) => `全系列 ${count} 款碳纤维车圈参数速查总表`,
    matrixNote: '单位说明：框高、内宽、外宽、ERD 为 mm；重量为 g（正负公差依工艺标准）；胎压为 psi。孔位、版本及外观均可按客户需求定制。',
    matrixHeaders: ['型号', '类别 / 场景', '轮径', '结构', '框高', '内宽 / 外宽', '参考重量', 'ERD', '最大胎压'],
    legend1Title: '核心工艺与版本选项',
    legend1Body: '提供普通版与轻量版碳布方案；支持 UD / 3K / 12K 纹路、哑光 / 亮光清漆及定制水标贴花。',
    legend2Title: '模具与参数核对',
    legend2Body: '下列各页提供每一型号等比缩放的 CAD 截面尺寸图，便于轮组工程师核对胎唇钩槽与内腔结构。',
    cadLabel: 'CAD 截面尺寸图',
    disciplinePrefix: '适配',
    sampleLabel: '轮组示例',
    backEyebrow: 'OEM / ODM CUSTOMIZATION & CONTACT',
    backTitle: '支持定制开发与批量 OEM / ODM 配套',
    oemCapabilities: [
      '车圈框高、内宽与辐条孔位结构定制（支持 Hooked / Hookless）',
      '普通版 / 轻量版碳纱铺层重量版本定制与力学结构调校',
      '表面工艺（UD / 3K / 12K / 大理石纹、哑光 / 亮光）与涂装贴花',
      '从需求沟通、CAD 截面确认、打样测试到小批试产与批量交付',
    ],
    backCompanyLabel: '公司全称',
    backPhoneLabel: '电话 / 微信咨询',
    backWebsiteLabel: '官方网站',
    backAddressLabel: '工厂地址',
    backQrTitle: '微信扫码洽谈合作',
  },
  en: {
    htmlLang: 'en',
    docTitle: 'Fujian Fengzhanhong Composites - 2026 Carbon Fiber Rim Product Catalog',
    companyName: COMPANY_PROFILE.enName,
    companySubName: 'FENGZHANHONG COMPOSITE MATERIALS · NINGHUA, FUJIAN, CHINA',
    address: COMPANY_PROFILE.addressEn,
    editionTag: 'PRODUCT CATALOG · 2026',
    editionSub: (count) => `CARBON FIBER RIMS (${count} MODELS)`,
    coverEyebrow: 'FENGZHANHONG / COMPOSITE MATERIALS',
    coverTitle: 'Carbon Fiber Bicycle Rim<br>Catalog & Cross-Section Guide',
    coverSubtitle: 'CAD Rim Profiles, Layup Options & Engineering Specifications for OEM / ODM Brands',
    coverLead:
      'Complete mold lineup across Road Disc (R-Series, Wave Rim, 20-Inch 451), MTB / Trail (M30CB & G24), and Triathlon / Time Trial (R88 & T003 Closed Disc), backed by agile prototyping and volume production.',
    metrics: [
      { value: '2024', label: 'Company Founded' },
      { value: '100+', label: 'Production Team' },
      { value: '6,000 m²', label: 'Factory Floor Area' },
      { value: '700+', label: 'Rims Produced / Day' },
    ],
    siteEyebrow: 'MANUFACTURING SITE',
    siteCaption: 'Phase 1: 2 Rim Production Lines · Molding / CNC / QC',
    contactEyebrow: 'CORPORATE CONTACT · DIRECT FACTORY',
    phoneLabel: 'Phone / WeChat',
    emailLabel: 'Email',
    websiteLabel: 'Website',
    addressLabel: 'Factory Address',
    qrCaption: 'Scan WeChat QR for Specs & Quotes',
    issueLabel: 'Issue Date',
    sectionMatrixTag: '01 · MODEL MATRIX',
    sectionDetailTag: '02 · RIM PROFILES & SPECS',
    footerContactPrefix: 'Tel / WeChat',
    matrixEyebrow: 'MODEL MATRIX OVERVIEW',
    matrixTitle: (count) => `${count} Carbon Fiber Rim Models Quick-Reference Matrix`,
    matrixNote: 'Units: Rim depth, inner/outer width, and ERD in mm; weight in g (manufacturing tolerance applies); pressure in psi. Drilling, layup, and finish are customizable.',
    matrixHeaders: ['Model', 'Category / Use', 'Size', 'Type', 'Depth', 'Inner / Outer', 'Weight', 'ERD', 'Max PSI'],
    legend1Title: 'Layup & Surface Options',
    legend1Body: 'Available in Standard and Light layup builds, with UD / 3K / 12K weave, matte or glossy clear coat, and custom water-transfer decals.',
    legend2Title: 'CAD Cross-Section Reference',
    legend2Body: 'Following pages show proportional CAD cross-section profiles with bead hook geometry and cavity dimensions for wheel engineering review.',
    cadLabel: 'CAD Cross-Section Profile',
    disciplinePrefix: 'Fit',
    sampleLabel: 'Wheel Sample',
    backEyebrow: 'OEM / ODM CUSTOMIZATION & CONTACT',
    backTitle: 'Custom Engineering & Volume OEM / ODM Supply',
    oemCapabilities: [
      'Custom rim depth, internal width, and spoke hole drilling (Hooked / Hookless)',
      'Standard or Light carbon layup tuning for target stiffness and weight',
      'Surface finishes (UD / 3K / 12K / Marbled, Matte / Glossy) & custom decals',
      'Full workflow from CAD profile review and prototyping to pilot & mass delivery',
    ],
    backCompanyLabel: 'Manufacturer',
    backPhoneLabel: 'Direct Tel / WeChat',
    backWebsiteLabel: 'Website',
    backAddressLabel: 'Factory Address',
    backQrTitle: 'Scan WeChat QR to Connect',
  },
};

const EN_VALUE_REPLACEMENTS = [
  ['普通版 / 轻量版', 'Standard / Light'],
  ['公路碟刹', 'Road Disc'],
  ['登山车圈', 'MTB'],
  ['20 英寸（451）', '20-Inch (451)'],
  ['普通版', 'Standard'],
  ['轻量版', 'Light'],
  ['波浪圈', 'Wave Rim'],
  ['场地', 'Track'],
  ['不适用', 'N/A'],
];

function translateValueToEnglish(rawValue) {
  let result = String(rawValue ?? '').trim();
  for (const [zhText, enText] of EN_VALUE_REPLACEMENTS) {
    result = result.split(zhText).join(enText);
  }
  return result;
}

function parseCliArgs(argv) {
  let outputDir = DEFAULT_OUTPUT_DIR;
  let htmlOnly = false;
  let localeArg = 'all';

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--html-only') {
      htmlOnly = true;
    } else if (arg === '--output-dir' && argv[i + 1]) {
      outputDir = argv[i + 1];
      i += 1;
    } else if (arg === '--locale' && argv[i + 1]) {
      localeArg = argv[i + 1];
      i += 1;
    }
  }

  const locales = localeArg === 'all' ? ['zh-CN', 'en'] : [localeArg];
  for (const loc of locales) {
    if (loc !== 'zh-CN' && loc !== 'en') {
      throw new Error(`[CRITICAL] Unsupported locale "${loc}". Use zh-CN, en, or all.`);
    }
  }

  return { outputDir, htmlOnly, locales };
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getMimeType(filePath) {
  const ext = extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  throw new Error(`[CRITICAL] Unsupported asset extension for brochure: ${filePath}`);
}

function toDataUri(filePath) {
  if (!existsSync(filePath)) {
    throw new Error(`[CRITICAL] Brochure asset missing: ${filePath}`);
  }
  const bytes = readFileSync(filePath);
  return `data:${getMimeType(filePath)};base64,${bytes.toString('base64')}`;
}

/**
 * Re-encode WebP or oversized raster images into compact JPEG/PNG assets using ffmpeg
 * so Chromium PDF export embeds native JPEG streams without WebP-to-Flate bloat.
 */
async function optimizeAssetDataUri(filePath, profile, tempDir, cacheMap) {
  if (!existsSync(filePath)) {
    throw new Error(`[CRITICAL] Brochure asset missing: ${filePath}`);
  }
  const cacheKey = `${profile}:${filePath}`;
  if (cacheMap.has(cacheKey)) {
    return cacheMap.get(cacheKey);
  }

  let dataUri;
  if (profile === 'cad') {
    dataUri = toDataUri(filePath);
  } else {
    const outFileName = `${cacheMap.size}-${profile}.${profile === 'qr' || profile === 'wordmark' ? 'png' : 'jpg'}`;
    const outPath = join(tempDir, outFileName);

    if (profile === 'factory') {
      await execFileAsync('ffmpeg', [
        '-y',
        '-i',
        filePath,
        '-vf',
        'scale=760:-2:flags=lanczos',
        '-q:v',
        '6',
        outPath,
      ], { timeout: 20_000 });
    } else if (profile === 'sample') {
      await execFileAsync('ffmpeg', [
        '-y',
        '-i',
        filePath,
        '-filter_complex',
        '[0:v]scale=220:-2:flags=lanczos[fg];color=white:s=220x220[bg];[bg][fg]scale2ref[bg2][fg2];[bg2][fg2]overlay=shortest=1,format=yuvj420p',
        '-frames:v',
        '1',
        '-q:v',
        '7',
        outPath,
      ], { timeout: 20_000 });
    } else if (profile === 'qr') {
      await execFileAsync('ffmpeg', [
        '-y',
        '-i',
        filePath,
        '-vf',
        'scale=320:320:flags=area,format=gray',
        '-compression_level',
        '9',
        outPath,
      ], { timeout: 20_000 });
    } else if (profile === 'wordmark') {
      await execFileAsync('ffmpeg', [
        '-y',
        '-i',
        filePath,
        '-vf',
        'scale=380:-2:flags=lanczos',
        '-compression_level',
        '9',
        outPath,
      ], { timeout: 20_000 });
    } else {
      throw new Error(`[CRITICAL] Unknown image optimization profile: ${profile}`);
    }

    dataUri = toDataUri(outPath);
  }

  cacheMap.set(cacheKey, dataUri);
  return dataUri;
}

function resolveAssetDiskPath(assetUrl, uploadDir) {
  if (!assetUrl) {
    throw new Error('[CRITICAL] Encountered empty product image URL while building brochure');
  }
  if (assetUrl.startsWith('/uploads/')) {
    return join(uploadDir, assetUrl.slice('/uploads/'.length));
  }
  if (assetUrl.startsWith('/images/')) {
    return resolve('public', 'images', assetUrl.slice('/images/'.length));
  }
  throw new Error(`[CRITICAL] Unexpected image URL format in brochure builder: ${assetUrl}`);
}

function formatMatrixMetric(specs, labelZh, locale, suffix) {
  const found = specs.find((spec) => spec.labelZh === labelZh);
  let raw = String(found?.value ?? '').trim();
  if (!raw || raw === '—' || raw === '-') return '—';
  if (locale === 'en') {
    raw = translateValueToEnglish(raw);
  }
  if (raw === '不适用' || raw.toUpperCase() === 'N/A') return raw;
  return suffix ? `${raw} ${suffix}` : raw;
}

function formatMatrixWidthPair(specs, locale) {
  const inner = formatMatrixMetric(specs, '车圈内宽', locale, '');
  const outer = formatMatrixMetric(specs, '车圈外宽', locale, '');
  if (inner === '—' && outer === '—') return '—';
  return `${inner} / ${outer} mm`;
}

function findSpecValue(specs, labelZh, locale) {
  const found = specs.find((spec) => spec.labelZh === labelZh);
  if (!found || !found.value) return '—';
  const raw = locale === 'en' ? translateValueToEnglish(found.value) : String(found.value);
  return found.unit ? `${raw} ${found.unit}` : raw;
}

async function loadBrochureData(databasePath, uploadDir, tempDir) {
  if (!existsSync(databasePath)) {
    throw new Error(`[CRITICAL] Product database not found at ${databasePath}`);
  }

  const cacheMap = new Map();
  const db = new Database(databasePath, { readonly: true });

  try {
    const category = db
      .prepare('SELECT id, name_zh, name_en, description_zh FROM product_categories WHERE slug = ?')
      .get('carbon-rims');
    if (!category) {
      throw new Error('[CRITICAL] Built-in category "carbon-rims" not found in database');
    }

    const products = db
      .prepare(`
        SELECT id, slug, model_number, name_zh, name_en, summary_zh, summary_en,
               specifications_json, images_json, featured
        FROM products
        WHERE category_id = ? AND status = 'published'
        ORDER BY sort_order ASC, created_at ASC
      `)
      .all(category.id);

    if (!products.length) {
      throw new Error('[CRITICAL] No published carbon-rims products found to build catalog');
    }

    const settingsRow = db
      .prepare('SELECT value_json FROM company_site_settings WHERE key = ?')
      .get('contact_channels');
    if (!settingsRow?.value_json) {
      throw new Error('[CRITICAL] contact_channels missing from company_site_settings');
    }
    const contactSettings = JSON.parse(settingsRow.value_json);

    const parsedProducts = [];
    for (const row of products) {
      const specs = JSON.parse(row.specifications_json || '[]');
      const images = JSON.parse(row.images_json || '[]');
      if (!images.length) {
        throw new Error(`[CRITICAL] Product ${row.model_number || row.slug} has no images`);
      }

      const primaryImageUri = await optimizeAssetDataUri(
        resolveAssetDiskPath(images[0].url, uploadDir),
        'cad',
        tempDir,
        cacheMap,
      );
      const secondaryImageUri = images[1]?.url
        ? await optimizeAssetDataUri(
          resolveAssetDiskPath(images[1].url, uploadDir),
          'sample',
          tempDir,
          cacheMap,
        )
        : '';

      parsedProducts.push({
        id: row.id,
        slug: row.slug,
        modelNumber: row.model_number,
        nameZh: row.name_zh,
        nameEn: row.name_en,
        summaryZh: row.summary_zh,
        summaryEn: row.summary_en,
        specs,
        primaryImageUri,
        secondaryImageUri,
      });
    }

    const wordmarkUri = await optimizeAssetDataUri(
      resolve('public', 'images', 'fujian-fengzhanhong-company-wordmark.webp'),
      'wordmark',
      tempDir,
      cacheMap,
    );
    const factoryPhotoUri = await optimizeAssetDataUri(
      resolve('public', 'images', 'fujian-fengzhanhong-current-factory-photo.webp'),
      'factory',
      tempDir,
      cacheMap,
    );
    const qrDiskPath = contactSettings.wechatQrImage
      ? resolveAssetDiskPath(contactSettings.wechatQrImage, uploadDir)
      : resolve('public', 'images', 'fengzhanhong-wechat-qr.jpg');
    const wechatQrUri = await optimizeAssetDataUri(qrDiskPath, 'qr', tempDir, cacheMap);

    return {
      category,
      products: parsedProducts,
      contact: {
        phone: contactSettings.phone || '+86 17350519795',
        email: contactSettings.email || '',
        wechatQrUri,
      },
      assets: {
        wordmarkUri,
        factoryPhotoUri,
      },
    };
  } finally {
    db.close();
  }
}

function renderSheetChromeHeader(pageNumber, totalPages, wordmarkUri, sectionTag, copy) {
  return `
    <header class="sheet-header">
      <div class="sheet-header__brand">
        <img src="${wordmarkUri}" alt="${escapeHtml(copy.companyName)}">
        <span>${escapeHtml(copy.companyName)}</span>
      </div>
      <div class="sheet-header__meta">
        <span class="sheet-header__tag">${escapeHtml(sectionTag)}</span>
        <span class="sheet-header__page">${String(pageNumber).padStart(2, '0')} / ${String(totalPages).padStart(2, '0')}</span>
      </div>
    </header>
  `;
}

function renderSheetChromeFooter(contact, copy) {
  const emailPart = contact.email ? `<span>Email: ${escapeHtml(contact.email)}</span>` : '';
  return `
    <footer class="sheet-footer">
      <span class="sheet-footer__address">${escapeHtml(copy.companyName)} · ${escapeHtml(copy.address)}</span>
      <span class="sheet-footer__contacts">
        <span>${escapeHtml(copy.footerContactPrefix)}: ${escapeHtml(contact.phone)}</span>
        ${emailPart}
        <span>${escapeHtml(COMPANY_PROFILE.website.replace('https://', ''))}</span>
      </span>
    </footer>
  `;
}

function renderCoverSheet(data, totalPages, copy) {
  const { contact, assets, products } = data;
  const issueMonth = new Date().toISOString().slice(0, 7);

  return `
    <section class="sheet sheet--cover">
      <div class="cover-top">
        <div class="cover-brand-pill">
          <img src="${assets.wordmarkUri}" alt="${escapeHtml(copy.companyName)}">
        </div>
        <div class="cover-edition">
          <span>${escapeHtml(copy.editionTag)}</span>
          <strong>${escapeHtml(copy.editionSub(products.length))}</strong>
        </div>
      </div>

      <div class="cover-hero">
        <div class="cover-hero__copy">
          <p class="eyebrow">${escapeHtml(copy.coverEyebrow)}</p>
          <h1>${copy.coverTitle}</h1>
          <p class="cover-subtitle">${escapeHtml(copy.coverSubtitle)}</p>
          <p class="cover-lead">${escapeHtml(copy.coverLead)}</p>
          <div class="cover-metrics">
            ${copy.metrics
              .map(
                (item) => `
                <div class="cover-metric-card">
                  <strong>${escapeHtml(item.value)}</strong>
                  <span>${escapeHtml(item.label)}</span>
                </div>
              `,
              )
              .join('')}
          </div>
        </div>

        <div class="cover-hero__visual">
          <img class="cover-factory-photo" src="${assets.factoryPhotoUri}" alt="${escapeHtml(copy.companyName)}">
          <div class="cover-visual-caption">
            <span>${escapeHtml(copy.siteEyebrow)}</span>
            <strong>${escapeHtml(copy.siteCaption)}</strong>
          </div>
        </div>
      </div>

      <div class="cover-contact-plate">
        <div class="cover-contact-plate__info">
          <p class="cover-contact-label">${escapeHtml(copy.contactEyebrow)}</p>
          <h2>${escapeHtml(copy.companyName)}</h2>
          <p class="cover-company-en">${escapeHtml(copy.companySubName)}</p>
          <dl class="cover-contact-list">
            <div>
              <dt>${escapeHtml(copy.phoneLabel)}</dt>
              <dd class="mono-strong">${escapeHtml(contact.phone)}</dd>
            </div>
            ${contact.email ? `<div><dt>${escapeHtml(copy.emailLabel)}</dt><dd class="mono-strong">${escapeHtml(contact.email)}</dd></div>` : ''}
            <div>
              <dt>${escapeHtml(copy.websiteLabel)}</dt>
              <dd class="mono-strong">${escapeHtml(COMPANY_PROFILE.website)}</dd>
            </div>
            <div>
              <dt>${escapeHtml(copy.addressLabel)}</dt>
              <dd>${escapeHtml(copy.address)}</dd>
            </div>
          </dl>
        </div>
        <div class="cover-contact-plate__qr">
          <img src="${contact.wechatQrUri}" alt="WeChat QR">
          <span>${escapeHtml(copy.qrCaption)}</span>
        </div>
      </div>

      <div class="cover-bottom-bar">
        <span>${escapeHtml(copy.issueLabel)}: ${escapeHtml(issueMonth)}</span>
        <span>01 / ${String(totalPages).padStart(2, '0')}</span>
      </div>
    </section>
  `;
}

function renderOverviewMatrixSheet(data, pageNumber, totalPages, locale, copy) {
  const rowsHtml = data.products
    .map((product) => {
      const specs = product.specs;
      const category = formatMatrixMetric(specs, '产品类别', locale, '');
      const discipline = formatMatrixMetric(specs, '适配场景', locale, '');
      const wheelSize = formatMatrixMetric(specs, '适用轮径', locale, '');
      const structure = formatMatrixMetric(specs, '车圈结构', locale, '');
      const depth = formatMatrixMetric(specs, '框高', locale, 'mm');
      const widthPair = formatMatrixWidthPair(specs, locale);
      const weight = formatMatrixMetric(specs, '车圈重量', locale, 'g');
      const erd = formatMatrixMetric(specs, 'ERD 值', locale, 'mm');
      const pressure = formatMatrixMetric(specs, '最大胎压', locale, 'psi');

      return `
        <tr>
          <td class="matrix-model nowrap"><strong>${escapeHtml(product.modelNumber)}</strong></td>
          <td>${escapeHtml(category)}<small>${escapeHtml(discipline)}</small></td>
          <td class="mono nowrap">${escapeHtml(wheelSize)}</td>
          <td class="nowrap">${escapeHtml(structure)}</td>
          <td class="mono nowrap">${escapeHtml(depth)}</td>
          <td class="mono nowrap">${escapeHtml(widthPair)}</td>
          <td class="mono">${escapeHtml(weight)}</td>
          <td class="mono nowrap">${escapeHtml(erd)}</td>
          <td class="mono nowrap">${escapeHtml(pressure)}</td>
        </tr>
      `;
    })
    .join('');

  const headersHtml = copy.matrixHeaders.map((h) => `<th>${escapeHtml(h)}</th>`).join('');

  return `
    <section class="sheet">
      ${renderSheetChromeHeader(pageNumber, totalPages, data.assets.wordmarkUri, copy.sectionMatrixTag, copy)}
      <div class="sheet-body sheet-body--matrix">
        <div class="matrix-intro">
          <div>
            <p class="eyebrow">${escapeHtml(copy.matrixEyebrow)}</p>
            <h2>${escapeHtml(copy.matrixTitle(data.products.length))}</h2>
          </div>
          <p class="matrix-note">${escapeHtml(copy.matrixNote)}</p>
        </div>

        <table class="matrix-table">
          <thead>
            <tr>${headersHtml}</tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <div class="matrix-legend">
          <div class="matrix-legend__item">
            <strong>${escapeHtml(copy.legend1Title)}</strong>
            <span>${escapeHtml(copy.legend1Body)}</span>
          </div>
          <div class="matrix-legend__item">
            <strong>${escapeHtml(copy.legend2Title)}</strong>
            <span>${escapeHtml(copy.legend2Body)}</span>
          </div>
        </div>
      </div>
      ${renderSheetChromeFooter(data.contact, copy)}
    </section>
  `;
}

function renderProductCard(product, indexLabel, locale, copy) {
  const category = findSpecValue(product.specs, '产品类别', locale);
  const discipline = findSpecValue(product.specs, '适配场景', locale);
  const titleMain = locale === 'en' ? product.nameEn : product.nameZh;
  const titleSecondary = locale === 'en' ? `Model ${product.modelNumber}` : product.nameEn;
  const summaryText = locale === 'en' ? product.summaryEn : product.summaryZh;

  const specRowsHtml = product.specs
    .map((spec) => {
      const label = locale === 'en' ? (spec.labelEn || spec.labelZh) : spec.labelZh;
      const val = locale === 'en' ? translateValueToEnglish(spec.value) : String(spec.value);
      return `
        <div class="spec-row">
          <dt>${escapeHtml(label)}</dt>
          <dd>${escapeHtml(val)}${spec.unit ? ` <span class="unit">${escapeHtml(spec.unit)}</span>` : ''}</dd>
        </div>
      `;
    })
    .join('');

  return `
    <article class="rim-card">
      <div class="rim-card__visual-col">
        <div class="rim-card__badge-row">
          <span class="rim-index">${escapeHtml(indexLabel)}</span>
          <span class="rim-category-tag">${escapeHtml(category)}</span>
        </div>
        <div class="rim-cad-stage">
          <img class="rim-cad-img" src="${product.primaryImageUri}" alt="${escapeHtml(titleMain)}">
          ${
            product.secondaryImageUri
              ? `<div class="rim-sample-inset">
                  <img src="${product.secondaryImageUri}" alt="${escapeHtml(titleMain)}">
                  <span>${escapeHtml(copy.sampleLabel)}</span>
                </div>`
              : ''
          }
        </div>
        <div class="rim-visual-caption">
          <span>${escapeHtml(copy.cadLabel)}</span>
          <span>${escapeHtml(copy.disciplinePrefix)}: ${escapeHtml(discipline)}</span>
        </div>
      </div>

      <div class="rim-card__spec-col">
        <div class="rim-card__title-block">
          <div class="rim-card__model-row">
            <span class="rim-model-pill">${escapeHtml(product.modelNumber)}</span>
            <span class="rim-en-title">${escapeHtml(titleSecondary)}</span>
          </div>
          <h3>${escapeHtml(titleMain)}</h3>
          <p class="rim-summary">${escapeHtml(summaryText)}</p>
        </div>

        <dl class="rim-spec-list">
          ${specRowsHtml}
        </dl>
      </div>
    </article>
  `;
}

function renderBackOemContactBlock(contact, copy) {
  return `
    <div class="back-oem-card">
      <div class="back-oem-card__left">
        <p class="eyebrow">${escapeHtml(copy.backEyebrow)}</p>
        <h3>${escapeHtml(copy.backTitle)}</h3>
        <ul class="oem-bullet-list">
          ${copy.oemCapabilities.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>
        <div class="back-contact-grid">
          <div>
            <span>${escapeHtml(copy.backCompanyLabel)}</span>
            <strong>${escapeHtml(copy.companyName)}</strong>
          </div>
          <div>
            <span>${escapeHtml(copy.backPhoneLabel)}</span>
            <strong class="mono">${escapeHtml(contact.phone)}</strong>
          </div>
          <div>
            <span>${escapeHtml(copy.backWebsiteLabel)}</span>
            <strong class="mono">${escapeHtml(COMPANY_PROFILE.website)}</strong>
          </div>
          <div>
            <span>${escapeHtml(copy.backAddressLabel)}</span>
            <strong>${escapeHtml(copy.address)}</strong>
          </div>
        </div>
      </div>

      <div class="back-oem-card__qr">
        <img src="${contact.wechatQrUri}" alt="WeChat QR">
        <strong>${escapeHtml(copy.backQrTitle)}</strong>
        <span>${escapeHtml(contact.phone)}</span>
      </div>
    </div>
  `;
}

function buildBrochureHtml(data, locale) {
  const copy = LOCALE_COPY[locale];
  const productPairs = [];
  for (let i = 0; i < data.products.length; i += 2) {
    productPairs.push(data.products.slice(i, i + 2));
  }

  const totalPages = 2 + productPairs.length;
  const coverHtml = renderCoverSheet(data, totalPages, copy);
  const matrixHtml = renderOverviewMatrixSheet(data, 2, totalPages, locale, copy);

  const detailSheetsHtml = productPairs
    .map((pair, pairIndex) => {
      const pageNumber = 3 + pairIndex;
      const firstIndex = pairIndex * 2 + 1;
      const cardsHtml = pair
        .map((product, offset) => renderProductCard(product, `MODEL ${String(firstIndex + offset).padStart(2, '0')}`, locale, copy))
        .join('');
      const extraBottomHtml = pair.length === 1 ? renderBackOemContactBlock(data.contact, copy) : '';

      return `
        <section class="sheet">
          ${renderSheetChromeHeader(pageNumber, totalPages, data.assets.wordmarkUri, copy.sectionDetailTag, copy)}
          <div class="sheet-body sheet-body--cards ${pair.length === 1 ? 'is-final-pair' : ''}">
            ${cardsHtml}
            ${extraBottomHtml}
          </div>
          ${renderSheetChromeFooter(data.contact, copy)}
        </section>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="${escapeHtml(copy.htmlLang)}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(copy.docTitle)}</title>
  <style>
    :root {
      --obsidian: #18181b;
      --ink: #141416;
      --ink-soft: #4b5563;
      --muted: #6b7280;
      --paper: #fafafa;
      --stage: #ffffff;
      --white: #ffffff;
      --line: rgba(20, 20, 22, 0.1);
      --line-strong: rgba(20, 20, 22, 0.2);
      --red: #b6202c;
      --gold: #c69d5e;
      --font-sans: ${locale === 'en'
        ? '"Inter", "Segoe UI", "Helvetica Neue", Arial, system-ui, sans-serif'
        : '"PingFang SC", "Microsoft YaHei UI", "Source Han Sans SC", "Noto Sans SC", system-ui, -apple-system, sans-serif'};
      --font-mono: "JetBrains Mono", "Consolas", "SFMono-Regular", ui-monospace, monospace;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    @page {
      size: A4 portrait;
      margin: 0;
    }

    html,
    body {
      background: #e5e7eb;
      color: var(--ink);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .catalog-document {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 18px;
      padding: 20px 0 40px;
    }

    .sheet {
      position: relative;
      width: 210mm;
      height: 297mm;
      padding: 11mm 13mm;
      background: var(--white);
      box-shadow: 0 12px 36px rgba(15, 23, 42, 0.14);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
      page-break-after: always;
      break-after: page;
    }

    .sheet:last-child {
      page-break-after: auto;
      break-after: auto;
    }

    .eyebrow {
      font-family: var(--font-mono);
      font-size: 8.5pt;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: var(--red);
      text-transform: uppercase;
    }

    .mono {
      font-family: var(--font-mono);
      font-variant-numeric: tabular-nums;
    }

    .mono-strong {
      font-family: var(--font-mono);
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }

    .nowrap {
      white-space: nowrap;
    }

    /* ================= Cover Page ================= */
    .sheet--cover {
      background: var(--paper);
      padding: 13mm 14mm 10mm;
    }

    .cover-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 5mm;
      border-bottom: 1.5px solid var(--obsidian);
    }

    .cover-brand-pill {
      display: inline-flex;
      align-items: center;
      padding: 2.5mm 4.5mm;
      border-radius: 999px;
      background: var(--white);
      border: 1px solid var(--line);
    }

    .cover-brand-pill img {
      height: 9mm;
      width: auto;
      object-fit: contain;
    }

    .cover-edition {
      text-align: right;
      display: flex;
      flex-direction: column;
      gap: 1mm;
    }

    .cover-edition span {
      font-family: var(--font-mono);
      font-size: 7.5pt;
      color: var(--muted);
      letter-spacing: 0.12em;
    }

    .cover-edition strong {
      font-family: var(--font-mono);
      font-size: 9.5pt;
      color: var(--obsidian);
      letter-spacing: 0.06em;
    }

    .cover-hero {
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 8mm;
      align-items: stretch;
      margin-top: 6mm;
      flex: 1;
    }

    .cover-hero__copy {
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .cover-hero__copy h1 {
      margin-top: 3.5mm;
      font-size: ${locale === 'en' ? '22pt' : '23.5pt'};
      font-weight: 800;
      line-height: 1.2;
      letter-spacing: -0.02em;
      color: var(--obsidian);
    }

    .cover-subtitle {
      margin-top: 2.5mm;
      font-family: var(--font-mono);
      font-size: 8.6pt;
      font-weight: 600;
      color: var(--gold);
    }

    .cover-lead {
      margin-top: 4.5mm;
      font-size: 9.3pt;
      line-height: 1.68;
      color: var(--ink-soft);
    }

    .cover-metrics {
      margin-top: 6mm;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 3mm;
    }

    .cover-metric-card {
      padding: 3.5mm 4mm;
      background: var(--white);
      border: 1px solid var(--line);
      border-left: 2.5px solid var(--red);
      border-radius: 3mm;
      display: flex;
      flex-direction: column;
      gap: 0.8mm;
    }

    .cover-metric-card strong {
      font-family: var(--font-mono);
      font-size: 14pt;
      color: var(--obsidian);
    }

    .cover-metric-card span {
      font-size: 8pt;
      color: var(--muted);
    }

    .cover-hero__visual {
      display: flex;
      flex-direction: column;
      background: var(--obsidian);
      border-radius: 4mm;
      overflow: hidden;
      border: 1px solid var(--line);
    }

    .cover-factory-photo {
      width: 100%;
      flex: 1;
      object-fit: cover;
      object-position: 62% center;
      min-height: 0;
    }

    .cover-visual-caption {
      padding: 3.5mm 4.5mm;
      background: var(--obsidian);
      color: var(--white);
      display: flex;
      flex-direction: column;
      gap: 0.8mm;
    }

    .cover-visual-caption span {
      font-family: var(--font-mono);
      font-size: 7pt;
      letter-spacing: 0.14em;
      color: var(--gold);
    }

    .cover-visual-caption strong {
      font-size: 8.5pt;
      font-weight: 600;
    }

    .cover-contact-plate {
      margin-top: 6mm;
      padding: 5.5mm 6mm;
      background: var(--obsidian);
      color: var(--white);
      border-radius: 4mm;
      border-top: 3px solid var(--red);
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 6mm;
      align-items: center;
    }

    .cover-contact-label {
      font-family: var(--font-mono);
      font-size: 7.5pt;
      letter-spacing: 0.14em;
      color: var(--gold);
    }

    .cover-contact-plate__info h2 {
      margin-top: 1.5mm;
      font-size: ${locale === 'en' ? '12.5pt' : '14pt'};
      font-weight: 700;
      line-height: 1.3;
    }

    .cover-company-en {
      margin-top: 0.8mm;
      font-size: 7.6pt;
      color: rgba(255, 255, 255, 0.65);
    }

    .cover-contact-list {
      margin-top: 3.5mm;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 2.2mm 5mm;
    }

    .cover-contact-list > div:last-child {
      grid-column: 1 / -1;
    }

    .cover-contact-list dt {
      font-size: 7.4pt;
      color: rgba(255, 255, 255, 0.58);
    }

    .cover-contact-list dd {
      margin-top: 0.4mm;
      font-size: 8.9pt;
      color: var(--white);
    }

    .cover-contact-plate__qr {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 1.8mm;
      padding: 2.8mm;
      background: var(--white);
      border-radius: 3mm;
      color: var(--obsidian);
      max-width: 35mm;
    }

    .cover-contact-plate__qr img {
      width: 28mm;
      height: 28mm;
      object-fit: contain;
    }

    .cover-contact-plate__qr span {
      font-size: 7pt;
      font-weight: 700;
      text-align: center;
      line-height: 1.3;
    }

    .cover-bottom-bar {
      margin-top: 4mm;
      padding-top: 2.5mm;
      border-top: 1px solid var(--line);
      display: flex;
      justify-content: space-between;
      font-family: var(--font-mono);
      font-size: 7.8pt;
      color: var(--muted);
    }

    /* ================= Inner Chrome ================= */
    .sheet-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 3mm;
      border-bottom: 1.5px solid var(--obsidian);
    }

    .sheet-header__brand {
      display: flex;
      align-items: center;
      gap: 3mm;
      min-width: 0;
    }

    .sheet-header__brand img {
      height: 6.2mm;
      width: auto;
      object-fit: contain;
      flex-shrink: 0;
    }

    .sheet-header__brand span {
      padding-left: 3mm;
      border-left: 1px solid var(--line-strong);
      font-size: ${locale === 'en' ? '7.8pt' : '8.5pt'};
      font-weight: 700;
      color: var(--obsidian);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sheet-header__meta {
      display: flex;
      align-items: center;
      gap: 3mm;
      font-family: var(--font-mono);
      flex-shrink: 0;
    }

    .sheet-header__tag {
      font-size: 7.8pt;
      font-weight: 700;
      color: var(--red);
    }

    .sheet-header__page {
      padding: 0.8mm 2.5mm;
      border-radius: 999px;
      background: var(--obsidian);
      color: var(--white);
      font-size: 7.5pt;
      font-weight: 700;
    }

    .sheet-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4mm;
      padding-top: 2.5mm;
      border-top: 1px solid var(--line);
      font-size: 7.2pt;
      color: var(--muted);
    }

    .sheet-footer__address {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .sheet-footer__contacts {
      display: flex;
      gap: 3mm;
      font-family: var(--font-mono);
      color: var(--ink);
      font-weight: 600;
      flex-shrink: 0;
    }

    /* ================= Overview Matrix ================= */
    .sheet-body {
      flex: 1;
      display: flex;
      flex-direction: column;
      padding-block: 4mm;
      min-height: 0;
    }

    .sheet-body--matrix {
      justify-content: space-between;
      gap: 4mm;
    }

    .matrix-intro h2 {
      margin-top: 1.5mm;
      font-size: 14.5pt;
      font-weight: 800;
      color: var(--obsidian);
    }

    .matrix-note {
      margin-top: 1.8mm;
      font-size: 8pt;
      line-height: 1.5;
      color: var(--ink-soft);
    }

    .matrix-table {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid var(--line-strong);
      font-size: 7.7pt;
    }

    .matrix-table th {
      background: var(--obsidian);
      color: var(--white);
      font-weight: 700;
      text-align: left;
      padding: 2.4mm 2mm;
      border-bottom: 2px solid var(--red);
      white-space: nowrap;
    }

    .matrix-table td {
      padding: 2.3mm 2mm;
      border-bottom: 1px solid var(--line);
      vertical-align: middle;
      color: var(--ink);
    }

    .matrix-table tbody tr:nth-child(even) {
      background: var(--paper);
    }

    .matrix-model strong {
      font-family: var(--font-mono);
      color: var(--red);
      font-size: 8.4pt;
    }

    .matrix-table td small {
      display: block;
      font-size: 6.7pt;
      color: var(--muted);
      margin-top: 0.4mm;
    }

    .matrix-legend {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4mm;
    }

    .matrix-legend__item {
      padding: 3.5mm 4mm;
      background: var(--paper);
      border: 1px solid var(--line);
      border-left: 2.5px solid var(--gold);
      border-radius: 2.5mm;
      display: flex;
      flex-direction: column;
      gap: 1mm;
    }

    .matrix-legend__item strong {
      font-size: 8.4pt;
      color: var(--obsidian);
    }

    .matrix-legend__item span {
      font-size: 7.6pt;
      line-height: 1.55;
      color: var(--ink-soft);
    }

    /* ================= Product Cards (2 per page) ================= */
    .sheet-body--cards {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 4.5mm;
    }

    .rim-card {
      flex: 1;
      max-height: 120mm;
      display: grid;
      grid-template-columns: 74mm 1fr;
      gap: 5mm;
      padding: 4mm;
      border: 1px solid var(--line-strong);
      border-top: 2.5px solid var(--red);
      border-radius: 3.5mm;
      background: var(--white);
      overflow: hidden;
    }

    .rim-card__visual-col {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 2mm;
      min-height: 0;
    }

    .rim-card__badge-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 2mm;
    }

    .rim-index {
      font-family: var(--font-mono);
      font-size: 7.4pt;
      font-weight: 700;
      color: var(--muted);
    }

    .rim-category-tag {
      padding: 0.6mm 2.4mm;
      border-radius: 999px;
      background: var(--paper);
      border: 1px solid var(--line);
      font-size: 7.2pt;
      font-weight: 600;
      color: var(--ink-soft);
    }

    .rim-cad-stage {
      position: relative;
      flex: 1;
      min-height: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 3.5mm;
      border: 1px solid var(--line);
      border-radius: 2.5mm;
      background: var(--stage);
      overflow: hidden;
    }

    .rim-cad-img {
      width: auto;
      height: auto;
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
    }

    .rim-sample-inset {
      position: absolute;
      right: 2mm;
      bottom: 2mm;
      width: 16.5mm;
      padding: 1mm;
      border: 1px solid var(--line-strong);
      border-radius: 2mm;
      background: var(--white);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.4mm;
    }

    .rim-sample-inset img {
      width: 100%;
      height: 12.5mm;
      object-fit: contain;
    }

    .rim-sample-inset span {
      font-size: 5.6pt;
      color: var(--muted);
      line-height: 1;
      text-align: center;
    }

    .rim-visual-caption {
      display: flex;
      justify-content: space-between;
      gap: 2mm;
      font-size: 6.9pt;
      color: var(--muted);
    }

    .rim-card__spec-col {
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      gap: 3mm;
      min-width: 0;
    }

    .rim-card__model-row {
      display: flex;
      align-items: center;
      gap: 2.5mm;
      flex-wrap: wrap;
    }

    .rim-model-pill {
      padding: 0.6mm 2.5mm;
      border-radius: 999px;
      background: var(--obsidian);
      color: var(--white);
      font-family: var(--font-mono);
      font-size: 7.8pt;
      font-weight: 700;
    }

    .rim-en-title {
      font-size: 7.4pt;
      color: var(--muted);
    }

    .rim-card__title-block h3 {
      margin-top: 1.2mm;
      font-size: 12pt;
      font-weight: 800;
      color: var(--obsidian);
      line-height: 1.25;
    }

    .rim-summary {
      margin-top: 0.8mm;
      font-size: 7.5pt;
      color: var(--ink-soft);
      line-height: 1.4;
    }

    .rim-spec-list {
      margin-top: 1.5mm;
      border-top: 1px solid var(--line-strong);
      display: grid;
      grid-template-columns: 1fr;
    }

    .spec-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 3mm;
      padding: 1.45mm 1.8mm;
      border-bottom: 1px solid var(--line);
      font-size: 7.5pt;
    }

    .spec-row:nth-child(odd) {
      background: #f8f7f4;
    }

    .spec-row dt {
      color: var(--ink-soft);
      white-space: nowrap;
    }

    .spec-row dd {
      font-family: var(--font-mono);
      font-weight: 700;
      color: var(--ink);
      text-align: right;
      font-variant-numeric: tabular-nums;
    }

    .spec-row dd .unit {
      font-weight: 500;
      color: var(--muted);
    }

    /* ================= Final Back OEM & Contact Block ================= */
    .back-oem-card {
      flex: 1;
      max-height: 118mm;
      padding: 5.5mm 6mm;
      border-radius: 3.5mm;
      background: var(--obsidian);
      color: var(--white);
      border-top: 3px solid var(--gold);
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 6mm;
      align-items: center;
    }

    .back-oem-card__left h3 {
      margin-top: 1.8mm;
      font-size: 13pt;
      font-weight: 700;
    }

    .oem-bullet-list {
      margin-top: 3mm;
      padding-left: 4.5mm;
      display: grid;
      gap: 1.5mm;
      font-size: 8pt;
      line-height: 1.48;
      color: rgba(255, 255, 255, 0.85);
    }

    .back-contact-grid {
      margin-top: 4mm;
      padding-top: 3.2mm;
      border-top: 1px solid rgba(255, 255, 255, 0.14);
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 2.2mm 5mm;
    }

    .back-contact-grid > div:last-child {
      grid-column: 1 / -1;
    }

    .back-contact-grid span {
      display: block;
      font-size: 7.2pt;
      color: rgba(255, 255, 255, 0.56);
    }

    .back-contact-grid strong {
      display: block;
      margin-top: 0.4mm;
      font-size: 8.4pt;
      color: var(--white);
    }

    .back-oem-card__qr {
      padding: 3.5mm;
      border-radius: 3mm;
      background: var(--white);
      color: var(--obsidian);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 1.5mm;
      text-align: center;
      max-width: 42mm;
    }

    .back-oem-card__qr img {
      width: 33mm;
      height: 33mm;
      object-fit: contain;
    }

    .back-oem-card__qr strong {
      font-size: 8pt;
      line-height: 1.3;
    }

    .back-oem-card__qr span {
      font-family: var(--font-mono);
      font-size: 7.8pt;
      color: var(--red);
      font-weight: 700;
    }

    @media print {
      html,
      body {
        background: var(--white);
      }

      .catalog-document {
        gap: 0;
        padding: 0;
      }

      .sheet {
        box-shadow: none;
        margin: 0;
      }
    }
  </style>
</head>
<body>
  <main class="catalog-document">
    ${coverHtml}
    ${matrixHtml}
    ${detailSheetsHtml}
  </main>
</body>
</html>`;
}

function findLocalChromiumBinary() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  return candidates.find((candidate) => existsSync(candidate)) || '';
}

async function exportHtmlToPdf(htmlPath, pdfPath) {
  const browserBinary = findLocalChromiumBinary();
  if (!browserBinary) {
    throw new Error('[CRITICAL] Neither Google Chrome nor Microsoft Edge was found to export PDF');
  }

  const fileUrl = pathToFileURL(resolve(htmlPath)).href;
  await execFileAsync(browserBinary, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--no-pdf-header-footer',
    '--print-to-pdf-no-header',
    `--print-to-pdf=${resolve(pdfPath)}`,
    fileUrl,
  ], { timeout: 45_000 });

  if (!existsSync(pdfPath) || statSync(pdfPath).size < 10_000) {
    throw new Error(`[CRITICAL] Generated PDF appears missing or unexpectedly small: ${pdfPath}`);
  }
}

async function main() {
  const { outputDir, htmlOnly, locales } = parseCliArgs(process.argv.slice(2));
  const databasePath = resolve(DEFAULT_DB_PATH);
  const uploadDir = resolve(DEFAULT_UPLOAD_DIR);
  const resolvedOutDir = resolve(outputDir);
  mkdirSync(resolvedOutDir, { recursive: true });

  const tempDir = mkdtempSync(join(tmpdir(), 'fzh-brochure-'));
  try {
    const data = await loadBrochureData(databasePath, uploadDir, tempDir);

    for (const locale of locales) {
      const suffix = locale === 'en' ? '-en' : '';
      const htmlPath = join(resolvedOutDir, `fengzhanhong-carbon-rims-catalog-2026${suffix}.html`);
      const pdfPath = join(resolvedOutDir, `fengzhanhong-carbon-rims-catalog-2026${suffix}.pdf`);
      const htmlContent = buildBrochureHtml(data, locale);

      writeFileSync(htmlPath, htmlContent, 'utf8');
      console.log(`[${locale}] HTML: ${htmlPath} (${statSync(htmlPath).size} bytes)`);

      if (!htmlOnly) {
        await exportHtmlToPdf(htmlPath, pdfPath);
        console.log(`[${locale}] PDF:  ${pdfPath} (${statSync(pdfPath).size} bytes)`);
      }
    }
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
