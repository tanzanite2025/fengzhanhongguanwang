import Database from 'better-sqlite3';
import { createHash, randomUUID } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { inflateRawSync } from 'node:zlib';

const DEFAULT_EXCEL_PATH = 'C:\\Users\\P16V\\Desktop\\WIEL\\风展红车圈产品截型图目录 -  的副本.xlsx';
const DEFAULT_DB_PATH = process.env.NUXT_PRODUCT_DATABASE_PATH || '.data/company-website-products.sqlite';
const DEFAULT_UPLOAD_DIR = process.env.NUXT_PRODUCT_UPLOAD_DIRECTORY || '.data/company-product-images';

const WHEELSET_PREVIEW_IMAGES = {
  R3324: '/images/carbon-wheelset-road-r3324-r4023-catalog-example.webp',
  R4023: '/images/carbon-wheelset-road-r3324-r4023-catalog-example.webp',
  R45: '/images/carbon-wheelset-road-r45-catalog-example.webp',
  R50: '/images/carbon-wheelset-road-r50-r5023-catalog-example.webp',
  R5023: '/images/carbon-wheelset-road-r50-r5023-catalog-example.webp',
  R60: '/images/carbon-wheelset-road-r60-catalog-example.webp',
  R4550: '/images/carbon-wheelset-road-r4550-wave-rim-catalog-example.webp',
  'R5028-20': '/images/carbon-wheelset-road-r5028-20-inch-451-catalog-example.webp',
  'M30CB-29': '/images/carbon-wheelset-mountain-m30cb-example.webp',
  'M30CB-275': '/images/carbon-wheelset-mountain-m30cb-example.webp',
  R88: '/images/carbon-wheelset-triathlon-r88-catalog-example.webp',
  T003: '/images/carbon-wheelset-triathlon-t003-closed-catalog-example.webp',
};

/**
 * Parse CLI arguments for the rim catalog importer.
 */
function parseCliArguments(argv) {
  let excelPath = DEFAULT_EXCEL_PATH;
  let databasePath = DEFAULT_DB_PATH;
  let uploadDirectory = DEFAULT_UPLOAD_DIR;
  let status = 'published';
  let dryRun = false;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--excel' && argv[index + 1]) {
      excelPath = argv[++index];
    } else if (arg === '--db' && argv[index + 1]) {
      databasePath = argv[++index];
    } else if (arg === '--uploads' && argv[index + 1]) {
      uploadDirectory = argv[++index];
    } else if (arg === '--status' && argv[index + 1]) {
      const nextStatus = argv[++index];
      if (nextStatus !== 'published' && nextStatus !== 'draft') {
        throw new Error(`Unsupported status "${nextStatus}". Expected "published" or "draft".`);
      }
      status = nextStatus;
    }
  }

  return {
    excelPath: resolve(excelPath),
    databasePath: resolve(databasePath),
    uploadDirectory: resolve(uploadDirectory),
    status,
    dryRun,
  };
}

/**
 * Extract all entries from an .xlsx ZIP buffer using Node's built-in zlib.
 */
function readZipEntries(buffer) {
  let eocdOffset = -1;
  for (let pos = buffer.length - 22; pos >= Math.max(0, buffer.length - 65557); pos -= 1) {
    if (buffer.readUInt32LE(pos) === 0x06054b50) {
      eocdOffset = pos;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('[CRITICAL] Invalid XLSX archive: End-of-Central-Directory record missing');
  }

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  let cursor = buffer.readUInt32LE(eocdOffset + 16);
  const entries = new Map();

  for (let i = 0; i < totalEntries; i += 1) {
    if (buffer.readUInt32LE(cursor) !== 0x02014b50) {
      throw new Error('[CRITICAL] Invalid XLSX archive: corrupt central directory header');
    }
    const compressionMethod = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = buffer.readUInt32LE(cursor + 42);
    const fileName = buffer.toString('utf8', cursor + 46, cursor + 46 + nameLength);
    cursor += 46 + nameLength + extraLength + commentLength;

    if (buffer.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
      throw new Error(`[CRITICAL] Invalid XLSX local header for ${fileName}`);
    }
    const localNameLength = buffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLength + localExtraLength;
    const rawSlice = buffer.subarray(dataStart, dataStart + compressedSize);

    if (compressionMethod === 0) {
      entries.set(fileName, Buffer.from(rawSlice));
    } else if (compressionMethod === 8) {
      entries.set(fileName, inflateRawSync(rawSlice));
    } else {
      throw new Error(`Unsupported ZIP compression method ${compressionMethod} for ${fileName}`);
    }
  }

  return entries;
}

function decodeXmlEntities(text) {
  return text
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

function parseXmlAttributes(attributeText) {
  const attrs = {};
  const attrPattern = /([A-Za-z0-9_:-]+)="([^"]*)"/g;
  let match;
  while ((match = attrPattern.exec(attributeText)) !== null) {
    attrs[match[1]] = decodeXmlEntities(match[2]);
  }
  return attrs;
}

function parseSharedStrings(xmlText) {
  if (!xmlText) return [];
  const strings = [];
  const siPattern = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let match;
  while ((match = siPattern.exec(xmlText)) !== null) {
    const parts = [];
    const textPattern = /<t(?:\s+[^>]*)?>([\s\S]*?)<\/t>/g;
    let textMatch;
    while ((textMatch = textPattern.exec(match[1])) !== null) {
      parts.push(decodeXmlEntities(textMatch[1]));
    }
    strings.push(parts.join(''));
  }
  return strings;
}

function parseWorksheetRows(sheetXml, sharedStrings) {
  const rows = [];
  const rowPattern = /<row\b([^>]*)>([\s\S]*?)<\/row>/g;
  let rowMatch;
  while ((rowMatch = rowPattern.exec(sheetXml)) !== null) {
    const rowAttrs = parseXmlAttributes(rowMatch[1]);
    const rowNumber = Number(rowAttrs.r || 0);
    const cells = {};
    const cellPattern = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cellMatch;
    while ((cellMatch = cellPattern.exec(rowMatch[2])) !== null) {
      const cellAttrs = parseXmlAttributes(cellMatch[1]);
      const cellBody = cellMatch[2] || '';
      const ref = cellAttrs.r || '';
      const colMatch = /^[A-Z]+/.exec(ref);
      const col = colMatch ? colMatch[0] : '';
      if (!col) continue;

      const formulaMatch = /<f\b[^>]*>([\s\S]*?)<\/f>/.exec(cellBody);
      const valueMatch = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(cellBody);
      const inlineMatch = /<is\b[^>]*>([\s\S]*?)<\/is>/.exec(cellBody);

      let value = '';
      if (cellAttrs.t === 's' && valueMatch) {
        value = sharedStrings[Number(valueMatch[1])] ?? '';
      } else if (cellAttrs.t === 'inlineStr' && inlineMatch) {
        const parts = [];
        const tPattern = /<t(?:\s+[^>]*)?>([\s\S]*?)<\/t>/g;
        let tMatch;
        while ((tMatch = tPattern.exec(inlineMatch[1])) !== null) {
          parts.push(decodeXmlEntities(tMatch[1]));
        }
        value = parts.join('');
      } else if (valueMatch) {
        value = decodeXmlEntities(valueMatch[1]);
      }

      cells[col] = {
        value: value.trim(),
        formula: formulaMatch ? decodeXmlEntities(formulaMatch[1]).trim() : '',
      };
    }
    rows.push({ rowNumber, cells });
  }
  return rows;
}

function parseWorkbookSheets(entries) {
  const workbookXml = entries.get('xl/workbook.xml')?.toString('utf8');
  const relsXml = entries.get('xl/_rels/workbook.xml.rels')?.toString('utf8');
  if (!workbookXml || !relsXml) {
    throw new Error('[CRITICAL] Missing workbook.xml or relationships in XLSX');
  }

  const relMap = new Map();
  const relPattern = /<Relationship\b([^>]*)\/>/g;
  let relMatch;
  while ((relMatch = relPattern.exec(relsXml)) !== null) {
    const attrs = parseXmlAttributes(relMatch[1]);
    if (attrs.Id && attrs.Target) {
      const normalizedTarget = attrs.Target.replace(/^\/+/, '');
      relMap.set(attrs.Id, normalizedTarget.startsWith('xl/') ? normalizedTarget : `xl/${normalizedTarget}`);
    }
  }

  const sheets = new Map();
  const sheetPattern = /<sheet\b([^>]*)\/>/g;
  let sheetMatch;
  while ((sheetMatch = sheetPattern.exec(workbookXml)) !== null) {
    const attrs = parseXmlAttributes(sheetMatch[1]);
    const rid = attrs['r:id'];
    if (attrs.name && rid && relMap.has(rid)) {
      sheets.set(attrs.name, relMap.get(rid));
    }
  }
  return sheets;
}

function parseCellImages(entries) {
  const cellImagesXml = entries.get('xl/cellimages.xml')?.toString('utf8');
  const cellImagesRelsXml = entries.get('xl/_rels/cellimages.xml.rels')?.toString('utf8');
  if (!cellImagesXml || !cellImagesRelsXml) return new Map();

  const relMap = new Map();
  const relPattern = /<Relationship\b([^>]*)\/>/g;
  let relMatch;
  while ((relMatch = relPattern.exec(cellImagesRelsXml)) !== null) {
    const attrs = parseXmlAttributes(relMatch[1]);
    if (attrs.Id && attrs.Target) {
      const target = attrs.Target.replace(/^\/+/, '');
      relMap.set(attrs.Id, target.startsWith('xl/') ? target : `xl/${target}`);
    }
  }

  const idToMedia = new Map();
  const blockPattern = /<etc:cellImage>([\s\S]*?)<\/etc:cellImage>|<[^>]*cellImage\b[^>]*>([\s\S]*?)<\/[^>]*cellImage>/g;
  let blockMatch;
  while ((blockMatch = blockPattern.exec(cellImagesXml)) !== null) {
    const body = blockMatch[1] || blockMatch[2] || '';
    const cNvPrMatch = /<xdr:cNvPr\b([^>]*)\/>/.exec(body);
    const blipMatch = /<a:blip\b([^>]*?)(?:\/>|>)/.exec(body);
    if (!cNvPrMatch || !blipMatch) continue;
    const cNvPrAttrs = parseXmlAttributes(cNvPrMatch[1]);
    const blipAttrs = parseXmlAttributes(blipMatch[1]);
    const imageId = cNvPrAttrs.name;
    const embedRelId = blipAttrs['r:embed'];
    if (imageId && embedRelId && relMap.has(embedRelId)) {
      idToMedia.set(imageId, relMap.get(embedRelId));
    }
  }
  return idToMedia;
}

function normalizeModelCode(rawCode) {
  const firstLine = String(rawCode || '').split(/\r?\n/)[0].trim();
  if (firstLine.startsWith('R5028-20')) return 'R5028-20';
  if (firstLine.startsWith('T003')) return 'T003';
  return firstLine;
}

function normalizeStructure(rawStructure) {
  const cleaned = String(rawStructure || '').trim();
  if (/^tubuless$/i.test(cleaned)) return 'Tubeless';
  return cleaned;
}

function normalizeWheelSize(rawWheelSize, modelCode) {
  const cleaned = String(rawWheelSize || '').trim();
  if (cleaned) return cleaned;
  if (modelCode === 'R5028-20') return '20 英寸（451）';
  return '';
}

function normalizePressureValue(rawPressure) {
  return String(rawPressure || '').replace(/psi/gi, '').trim();
}

function buildRimSlug(modelCode) {
  if (modelCode === 'T003') return 't003-closed-rim';
  if (modelCode === 'R4550') return 'r4550-wave-rim';
  return `${modelCode.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-rim`;
}

function translateRimCategory(categoryZh) {
  if (categoryZh === '公路碟刹') return 'Road Disc';
  if (categoryZh === '登山车圈') return 'MTB / Trail';
  return categoryZh;
}

function translateWheelSize(sizeZh) {
  if (sizeZh === '20 英寸（451）') return '20-inch (451)';
  return sizeZh;
}

function translateNote(noteZh) {
  if (noteZh === '波浪') return 'Wave-rim profile';
  return noteZh;
}

function buildGroupedRimProducts(sheet1Rows, sheet2Rows, cellImageIdToMedia) {
  const mediaByModel = new Map();
  for (const row of sheet2Rows) {
    if (row.rowNumber <= 1) continue;
    const modelCode = normalizeModelCode(row.cells.C?.value);
    const formula = row.cells.K?.formula || '';
    const idMatch = /DISPIMG\("([^"]+)"/.exec(formula);
    if (modelCode && idMatch && cellImageIdToMedia.has(idMatch[1])) {
      mediaByModel.set(modelCode, cellImageIdToMedia.get(idMatch[1]));
    }
  }

  const grouped = new Map();
  for (const row of sheet1Rows) {
    if (row.rowNumber <= 2) continue;
    const rawCode = row.cells.C?.value;
    if (!rawCode) continue;
    const modelCode = normalizeModelCode(rawCode);
    if (!grouped.has(modelCode)) grouped.set(modelCode, []);
    grouped.get(modelCode).push({
      seq: Number(row.cells.A?.value || 0),
      categoryZh: row.cells.B?.value || '',
      modelCode,
      version: row.cells.D?.value || '普通版',
      discipline: row.cells.E?.value || '',
      structure: normalizeStructure(row.cells.F?.value || ''),
      wheelSize: normalizeWheelSize(row.cells.G?.value || '', modelCode),
      innerWidth: row.cells.H?.value || '',
      depth: row.cells.I?.value || '',
      outerWidth: row.cells.J?.value || '',
      weight: row.cells.K?.value || '',
      tolerance: row.cells.L?.value || '',
      erd: row.cells.M?.value || '',
      maxPressure: normalizePressureValue(row.cells.S?.value || ''),
      note: (row.cells.U?.value || '').trim(),
    });
  }

  const products = [];
  let sortIndex = 0;

  for (const [modelCode, variants] of grouped.entries()) {
    sortIndex += 10;
    const first = variants[0];
    const isWave = first.note === '波浪' || modelCode === 'R4550';
    const isClosed = modelCode === 'T003';

    let rimDepth = first.depth;
    if (modelCode === 'R60' && rimDepth === '50') {
      console.warn('[WARN] Excel 中的 R60 框高当前仍为 50，已按确认口径规范为 60 mm。');
      rimDepth = '60';
    }

    const disciplines = [...new Set(variants.map((v) => v.discipline).filter(Boolean))].join(' / ');
    const versions = [...new Set(variants.map((v) => {
      if (variants.length > 1 && ['ENDURO', 'AM', 'XC'].includes(v.discipline)) {
        return v.discipline;
      }
      return v.version;
    }).filter(Boolean))].join(' / ');

    const weightLines = variants.map((v) => {
      const w = `${v.weight} ${v.tolerance}`.trim();
      if (variants.length === 1) return w;
      const tag = ['ENDURO', 'AM', 'XC'].includes(v.discipline) ? v.discipline : v.version;
      return `${tag} ${w}`;
    });
    const weightDisplay = weightLines.join(' · ');

    const erdDisplay = first.erd && first.erd !== '无' ? first.erd : '不适用';
    const erdUnit = first.erd && first.erd !== '无' ? 'mm' : '';

    const rimNameSuffixZh = isWave ? '波浪圈碳纤维车圈' : isClosed ? '碳纤维封闭车圈' : '碳纤维车圈';
    const rimNameSuffixEn = isWave ? 'Wave-Rim Carbon Rim' : isClosed ? 'Carbon Closed Rim' : 'Carbon Fiber Rim';

    const nameZh = modelCode === 'R5028-20'
      ? 'R5028-20 英寸（451）碳纤维车圈'
      : `${modelCode} ${rimNameSuffixZh}`;
    const nameEn = modelCode === 'R5028-20'
      ? 'R5028 20-Inch (451) Carbon Fiber Rim'
      : `${modelCode} ${rimNameSuffixEn}`;

    const depthSummaryZh = rimDepth ? `框高 ${rimDepth} mm，` : '';
    const depthSummaryEn = rimDepth ? `${rimDepth} mm depth, ` : '';
    const summaryZh = `${first.categoryZh} · ${first.wheelSize}，${depthSummaryZh}内宽 ${first.innerWidth} mm / 外宽 ${first.outerWidth} mm，${first.structure}。`;
    const summaryEn = `${translateRimCategory(first.categoryZh)} · ${translateWheelSize(first.wheelSize)}, ${depthSummaryEn}${first.innerWidth} mm inner / ${first.outerWidth} mm outer width, ${first.structure}.`;

    const descriptionZh = `${nameZh}，隶属风展红「${first.categoryZh}」碳纤维车圈序列。采用 ${first.structure} 结构设计，适配 ${first.wheelSize} 轮径${disciplines ? `与 ${disciplines} 骑行场景` : ''}。截面尺寸为内宽 ${first.innerWidth} mm${rimDepth ? `、框高 ${rimDepth} mm` : ''}、外宽 ${first.outerWidth} mm，参考克重 ${weightDisplay} g。`;
    const descriptionEn = `${nameEn} in Fengzhanhong's ${translateRimCategory(first.categoryZh)} carbon rim lineup. Built with a ${first.structure} profile for ${translateWheelSize(first.wheelSize)} builds${disciplines ? ` (${disciplines})` : ''}, featuring a ${first.innerWidth} mm inner width${rimDepth ? `, ${rimDepth} mm depth,` : ','} and ${first.outerWidth} mm outer width (${weightDisplay} g).`;

    const usageZh = disciplines
      ? `适用于 ${first.wheelSize} 规格的 ${disciplines} 骑行与轮组编织配套。`
      : `适用于 ${first.wheelSize} 规格碳纤维轮组编织配套。`;
    const usageEn = disciplines
      ? `Designed for ${translateWheelSize(first.wheelSize)} wheel builds targeting ${disciplines} applications.`
      : `Designed for ${translateWheelSize(first.wheelSize)} carbon wheel builds.`;

    const customizationZh = '支持按项目定制辐条孔数（如 20H / 21H / 24H / 28H / 32H）、表面涂装（UD/3K/免涂装/亮光/哑光）及品牌水标标识。';
    const customizationEn = 'Supports custom spoke hole drillings, surface finishes (UD/3K/raw/gloss/matte), and OEM/ODM brand decals per project.';

    const specifications = [
      { labelZh: '产品类别', labelEn: 'Rim Category', value: first.categoryZh, unit: '' },
      ...(disciplines ? [{ labelZh: '适配场景', labelEn: 'Discipline', value: disciplines, unit: '' }] : []),
      { labelZh: '产品版本', labelEn: 'Build Version', value: versions, unit: '' },
      { labelZh: '适用轮径', labelEn: 'Wheel Size', value: first.wheelSize, unit: '' },
      { labelZh: '车圈结构', labelEn: 'Rim Structure', value: first.structure, unit: '' },
      ...(rimDepth ? [{ labelZh: '框高', labelEn: 'Rim Depth', value: rimDepth, unit: 'mm' }] : []),
      { labelZh: '车圈内宽', labelEn: 'Inner Width', value: first.innerWidth, unit: 'mm' },
      { labelZh: '车圈外宽', labelEn: 'Outer Width', value: first.outerWidth, unit: 'mm' },
      { labelZh: '车圈重量', labelEn: 'Rim Weight', value: weightDisplay, unit: 'g' },
      { labelZh: 'ERD 值', labelEn: 'ERD', value: erdDisplay, unit: erdUnit },
      { labelZh: '最大胎压', labelEn: 'Max Tire Pressure', value: first.maxPressure, unit: 'psi' },
      ...(isWave || first.note ? [{ labelZh: '圈型特征', labelEn: 'Rim Profile', value: isWave ? '波浪圈' : first.note, unit: isWave ? '' : '' }] : []),
    ];

    products.push({
      modelCode,
      slug: buildRimSlug(modelCode),
      nameZh,
      nameEn,
      summaryZh,
      summaryEn,
      descriptionZh,
      descriptionEn,
      usageZh,
      usageEn,
      customizationZh,
      customizationEn,
      specificationNoteZh: '参数依据风展红车圈截型图目录整理，克重及公差以实际出厂标定及双方确认的项目规格为准。',
      specificationNoteEn: 'Specifications follow Fengzhanhong rim cross-section catalog data. Confirm final weights and tolerances per project.',
      specifications,
      mediaEntry: mediaByModel.get(modelCode) || '',
      exteriorPreviewImage: WHEELSET_PREVIEW_IMAGES[modelCode] || '',
      sortOrder: sortIndex,
      featured: ['R45', 'R50', 'R3324', 'G24'].includes(modelCode),
      noteEn: translateNote(first.note),
    });
  }

  return products;
}

/**
 * Save extracted media binary to uploads directory deduplicated by SHA-256 hash.
 */
async function ensureStoredUploadImage(binaryBuffer, extension, uploadDirectory, existingHashToUrl) {
  const hash = createHash('sha256').update(binaryBuffer).digest('hex');
  if (existingHashToUrl.has(hash)) {
    return existingHashToUrl.get(hash);
  }
  const fileName = `${randomUUID()}${extension}`;
  await writeFile(join(uploadDirectory, fileName), binaryBuffer);
  const url = `/uploads/${fileName}`;
  existingHashToUrl.set(hash, url);
  return url;
}

async function indexExistingUploadHashes(uploadDirectory) {
  await mkdir(uploadDirectory, { recursive: true });
  const hashToUrl = new Map();
  const entries = await readdir(uploadDirectory, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !/^[0-9a-f-]{36}\.(?:jpg|png|webp)$/i.test(entry.name)) continue;
    const data = await readFile(join(uploadDirectory, entry.name));
    const hash = createHash('sha256').update(data).digest('hex');
    hashToUrl.set(hash, `/uploads/${entry.name}`);
  }
  return hashToUrl;
}

async function run() {
  const options = parseCliArguments(process.argv.slice(2));
  const tempCopyPath = join(tmpdir(), `fzh-rim-import-${Date.now()}.xlsx`);

  try {
    await copyFile(options.excelPath, tempCopyPath);
  } catch (error) {
    throw new Error(`[CRITICAL] Could not read Excel file at ${options.excelPath}: ${error instanceof Error ? error.message : String(error)}`);
  }

  let entries;
  try {
    const zipBuffer = await readFile(tempCopyPath);
    entries = readZipEntries(zipBuffer);
  } finally {
    await rm(tempCopyPath, { force: true }).catch(() => undefined);
  }

  const sharedStrings = parseSharedStrings(entries.get('xl/sharedStrings.xml')?.toString('utf8'));
  const sheets = parseWorkbookSheets(entries);
  const sheet1Path = sheets.get('车圈产品截型目录表');
  const sheet2Path = sheets.get('Sheet2');
  if (!sheet1Path || !sheet2Path) {
    throw new Error('[CRITICAL] Required sheets "车圈产品截型目录表" or "Sheet2" not found in Excel workbook');
  }

  const sheet1Rows = parseWorksheetRows(entries.get(sheet1Path).toString('utf8'), sharedStrings);
  const sheet2Rows = parseWorksheetRows(entries.get(sheet2Path).toString('utf8'), sharedStrings);
  const cellImageIdToMedia = parseCellImages(entries);
  const rimProducts = buildGroupedRimProducts(sheet1Rows, sheet2Rows, cellImageIdToMedia);

  if (rimProducts.length === 0) {
    throw new Error('[CRITICAL] No rim products were extracted from Excel');
  }

  console.log(`Extracted ${rimProducts.length} carbon rim models from ${options.excelPath}`);
  if (options.dryRun) {
    for (const item of rimProducts) {
      console.log(`- ${item.modelCode} (${item.slug}) | specs=${item.specifications.length} | cad=${item.mediaEntry} | exterior=${item.exteriorPreviewImage || 'none'}`);
    }
    return;
  }

  await mkdir(dirname(options.databasePath), { recursive: true });
  const existingHashToUrl = await indexExistingUploadHashes(options.uploadDirectory);
  const database = new Database(options.databasePath);
  database.pragma('foreign_keys = ON');

  const category = database.prepare('SELECT id, slug FROM product_categories WHERE slug = ?').get('carbon-rims');
  if (!category) {
    database.close();
    throw new Error('[CRITICAL] Built-in category "carbon-rims" does not exist in database yet. Start the application once or run schema migration first.');
  }

  const now = new Date().toISOString();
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
      @specificationsJson, @imagesJson, @sortOrder, @featured, @status,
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
      status = excluded.status,
      meta_title_zh = excluded.meta_title_zh,
      meta_title_en = excluded.meta_title_en,
      meta_description_zh = excluded.meta_description_zh,
      meta_description_en = excluded.meta_description_en,
      updated_at = excluded.updated_at
  `);

  const preparedRows = [];
  for (const item of rimProducts) {
    const images = [];
    if (item.mediaEntry && entries.has(item.mediaEntry)) {
      const ext = extname(item.mediaEntry).toLowerCase() || '.png';
      const uploadedUrl = await ensureStoredUploadImage(
        entries.get(item.mediaEntry),
        ext,
        options.uploadDirectory,
        existingHashToUrl,
      );
      images.push({
        url: uploadedUrl,
        altZh: `${item.modelCode} 碳纤维车圈截面尺寸图`,
        altEn: `${item.modelCode} carbon fiber rim cross-section drawing`,
      });
    }
    if (item.exteriorPreviewImage) {
      images.push({
        url: item.exteriorPreviewImage,
        altZh: `${item.modelCode} 成品轮组外观示例图`,
        altEn: `${item.modelCode} finished wheelset example photo`,
      });
    }
    if (images.length === 0) {
      throw new Error(`[CRITICAL] Rim ${item.modelCode} has no images and cannot be published`);
    }

    preparedRows.push({
      id: randomUUID(),
      categoryId: category.id,
      slug: item.slug,
      modelNumber: item.modelCode,
      nameZh: item.nameZh,
      nameEn: item.nameEn,
      summaryZh: item.summaryZh,
      summaryEn: item.summaryEn,
      descriptionZh: item.descriptionZh,
      descriptionEn: item.descriptionEn,
      usageZh: item.usageZh,
      usageEn: item.usageEn,
      customizationZh: item.customizationZh,
      customizationEn: item.customizationEn,
      specificationNoteZh: item.specificationNoteZh,
      specificationNoteEn: item.specificationNoteEn,
      specificationsJson: JSON.stringify(item.specifications),
      imagesJson: JSON.stringify(images),
      sortOrder: item.sortOrder,
      featured: item.featured ? 1 : 0,
      status: options.status,
      metaTitleZh: item.nameZh,
      metaTitleEn: item.nameEn,
      metaDescriptionZh: item.summaryZh,
      metaDescriptionEn: item.summaryEn,
      now,
    });
  }

  const runImportTransaction = database.transaction(() => {
    for (const row of preparedRows) {
      upsertProduct.run(row);
    }
  });
  runImportTransaction();
  database.close();

  console.log(`Successfully imported ${preparedRows.length} published products into category "carbon-rims".`);
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
