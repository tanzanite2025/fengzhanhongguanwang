<script setup lang="ts">
import { ImagePlus, Layers, Plus, Save, Search, Trash2, UploadCloud } from '@lucide/vue';
import { companyWebsiteAdminPages } from '~/data/company-website-admin-navigation';
import type {
  CompanyProductAdminCatalogPayload,
  CompanyProductAdminCategory,
  CompanyProductAdminMutation,
  CompanyProductAdminRecord,
  CompanyProductCategorySpecTemplateField,
  CompanyProductImage,
  CompanyProductSpecification,
} from '~/types/company-product-catalog';

const props = defineProps<{
  section: 'products' | 'categories';
}>();

const { authenticated, currentAdminAccount } = useCompanyWebsiteAdminSessionState();
const activeCatalogSection = computed(() => props.section);
const categories = ref<CompanyProductAdminCategory[]>([]);
const products = ref<CompanyProductAdminRecord[]>([]);
const selectedCategoryId = ref('');
const selectedProductId = ref('');
const saving = ref(false);
const loading = ref(false);
const uploading = ref(false);
const statusMessage = ref('');
const errorMessage = ref('');
const isCreatingCategory = ref(false);
const isCreatingProduct = ref(false);

const categoryForm = reactive({
  id: '',
  slug: '',
  nameZh: '',
  nameEn: '',
  descriptionZh: '',
  descriptionEn: '',
  coverImage: '',
  sortOrder: 0,
  status: 'published' as 'draft' | 'published' | 'archived',
  specTemplate: [] as CompanyProductCategorySpecTemplateField[],
});

const productForm = reactive({
  id: '',
  categoryId: '',
  slug: '',
  modelNumber: '',
  nameZh: '',
  nameEn: '',
  summaryZh: '',
  summaryEn: '',
  descriptionZh: '',
  descriptionEn: '',
  usageZh: '',
  usageEn: '',
  customizationZh: '',
  customizationEn: '',
  specificationNoteZh: '图册数据为示例参数，实际配置以双方确认的项目规格为准。',
  specificationNoteEn: 'Catalog values are examples. Confirm final specifications for each project.',
  specifications: [] as CompanyProductSpecification[],
  images: [] as CompanyProductImage[],
  sortOrder: 0,
  featured: false,
  status: 'draft' as 'draft' | 'published' | 'archived',
  metaTitleZh: '',
  metaTitleEn: '',
  metaDescriptionZh: '',
  metaDescriptionEn: '',
});

const selectedCategory = computed(() => categories.value.find((category) => category.id === selectedCategoryId.value));
const selectedProduct = computed(() => products.value.find((product) => product.id === selectedProductId.value));
const selectedProductCategory = computed(() => categories.value.find((category) => category.id === productForm.categoryId));
const productSearchQuery = ref('');
const productStatusFilter = ref<'all' | 'published' | 'draft'>('all');
const filteredProducts = computed(() => {
  const keyword = productSearchQuery.value.trim().toLowerCase();
  return products.value.filter((product) => {
    if (productStatusFilter.value !== 'all' && product.status !== productStatusFilter.value) {
      return false;
    }
    if (!keyword) return true;
    return [product.nameZh, product.nameEn, product.modelNumber, product.slug]
      .some((field) => field.toLowerCase().includes(keyword));
  });
});

function getStatusBadgeClass(status: 'draft' | 'published' | 'archived'): string {
  if (status === 'published') return 'product-admin-status-badge product-admin-status-badge--published';
  if (status === 'draft') return 'product-admin-status-badge product-admin-status-badge--draft';
  return 'product-admin-status-badge product-admin-status-badge--archived';
}

function getStatusLabel(status: 'draft' | 'published' | 'archived'): string {
  if (status === 'published') return '已发布';
  if (status === 'draft') return '草稿';
  return '已归档';
}

function clearMessages(): void {
  statusMessage.value = '';
  errorMessage.value = '';
}

function getProductAdminErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const responseData = (error as { data?: { statusMessage?: string; message?: string } }).data;
    if (responseData?.statusMessage) return responseData.statusMessage;
    if (responseData?.message) return responseData.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return '保存失败，请稍后重试。';
}

async function refreshCompanyProductAdminCatalog(): Promise<void> {
  loading.value = true;
  try {
    const result = await $fetch<CompanyProductAdminCatalogPayload>('/api/admin/catalog');
    categories.value = result.categories;
    products.value = result.products;
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error && Number(error.statusCode) === 401) {
      authenticated.value = false;
      currentAdminAccount.value = undefined;
    } else {
      errorMessage.value = getProductAdminErrorMessage(error);
    }
  } finally {
    loading.value = false;
  }
}

function startNewCompanyProductCategory(): void {
  clearMessages();
  isCreatingCategory.value = true;
  selectedCategoryId.value = '';
  Object.assign(categoryForm, {
    id: '', slug: '', nameZh: '', nameEn: '', descriptionZh: '', descriptionEn: '',
    coverImage: '', sortOrder: categories.value.length * 10, status: 'published',
    specTemplate: [],
  });
}

function editCompanyProductCategory(category: CompanyProductAdminCategory): void {
  clearMessages();
  isCreatingCategory.value = false;
  selectedCategoryId.value = category.id;
  Object.assign(categoryForm, {
    id: category.id,
    slug: category.slug,
    nameZh: category.nameZh,
    nameEn: category.nameEn,
    descriptionZh: category.descriptionZh,
    descriptionEn: category.descriptionEn,
    coverImage: category.coverImage,
    sortOrder: category.sortOrder,
    status: category.status,
    specTemplate: (category.specTemplate || []).map((field) => ({ ...field })),
  });
}

function buildSpecificationsFromCategoryTemplate(
  category: CompanyProductAdminCategory | undefined,
): CompanyProductSpecification[] {
  if (!category?.specTemplate?.length) return [];
  return category.specTemplate.map((field) => ({
    labelZh: field.labelZh,
    labelEn: field.labelEn,
    value: '',
    unit: field.unit,
  }));
}

function startNewCompanyWebsiteProduct(): void {
  clearMessages();
  isCreatingProduct.value = true;
  selectedProductId.value = '';
  const defaultCategory = categories.value[0];
  Object.assign(productForm, {
    id: '', categoryId: defaultCategory?.id || '', slug: '', modelNumber: '',
    nameZh: '', nameEn: '', summaryZh: '', summaryEn: '', descriptionZh: '', descriptionEn: '',
    usageZh: '', usageEn: '', customizationZh: '', customizationEn: '',
    specificationNoteZh: '图册数据为示例参数，实际配置以双方确认的项目规格为准。',
    specificationNoteEn: 'Catalog values are examples. Confirm final specifications for each project.',
    specifications: buildSpecificationsFromCategoryTemplate(defaultCategory),
    images: [], sortOrder: products.value.length * 10, featured: false,
    status: 'draft', metaTitleZh: '', metaTitleEn: '', metaDescriptionZh: '', metaDescriptionEn: '',
  });
}

function editCompanyWebsiteProduct(product: CompanyProductAdminRecord): void {
  clearMessages();
  isCreatingProduct.value = false;
  selectedProductId.value = product.id;
  Object.assign(productForm, {
    ...product,
    specifications: product.specifications.map((specification) => ({ ...specification })),
    images: product.images.map((image) => ({ ...image })),
  });
}

async function saveCompanyProductCategory(): Promise<void> {
  clearMessages();
  saving.value = true;
  try {
    const operation: CompanyProductAdminMutation = {
      entity: 'category',
      operation: isCreatingCategory.value ? 'create' : 'update',
      id: categoryForm.id || undefined,
      values: {
        slug: categoryForm.slug,
        nameZh: categoryForm.nameZh,
        nameEn: categoryForm.nameEn,
        descriptionZh: categoryForm.descriptionZh,
        descriptionEn: categoryForm.descriptionEn,
        coverImage: categoryForm.coverImage,
        sortOrder: categoryForm.sortOrder,
        status: categoryForm.status,
        specTemplate: categoryForm.specTemplate,
      },
    };
    const result = await $fetch<CompanyProductAdminCatalogPayload>('/api/admin/catalog', { method: 'POST', body: operation });
    categories.value = result.categories;
    products.value = result.products;
    const matchingCategory = result.categories.find((category) => category.slug === categoryForm.slug);
    if (matchingCategory) editCompanyProductCategory(matchingCategory);
    statusMessage.value = '分类已保存。';
    isCreatingCategory.value = false;
  } catch (error) {
    errorMessage.value = getProductAdminErrorMessage(error);
  } finally {
    saving.value = false;
  }
}

async function saveCompanyWebsiteProduct(): Promise<void> {
  clearMessages();
  saving.value = true;
  try {
    const operation: CompanyProductAdminMutation = {
      entity: 'product',
      operation: isCreatingProduct.value ? 'create' : 'update',
      id: productForm.id || undefined,
      values: { ...productForm },
    };
    const result = await $fetch<CompanyProductAdminCatalogPayload>('/api/admin/catalog', { method: 'POST', body: operation });
    products.value = result.products;
    categories.value = result.categories;
    const matchingProduct = result.products.find((product) => product.slug === productForm.slug);
    if (matchingProduct) editCompanyWebsiteProduct(matchingProduct);
    statusMessage.value = '产品已保存。';
    isCreatingProduct.value = false;
  } catch (error) {
    errorMessage.value = getProductAdminErrorMessage(error);
  } finally {
    saving.value = false;
  }
}

async function deleteCompanyProductRecord(entity: 'category' | 'product', id: string): Promise<void> {
  if (!window.confirm(entity === 'category' ? '确认删除这个分类？' : '确认删除这条产品资料？')) return;
  clearMessages();
  saving.value = true;
  try {
    const result = await $fetch<CompanyProductAdminCatalogPayload>('/api/admin/catalog', {
      method: 'POST',
      body: { entity, operation: 'delete', id },
    });
    categories.value = result.categories;
    products.value = result.products;
    if (entity === 'category' && selectedCategoryId.value === id) startNewCompanyProductCategory();
    if (entity === 'product' && selectedProductId.value === id) startNewCompanyWebsiteProduct();
    statusMessage.value = entity === 'category' ? '分类已删除。' : '产品已删除。';
  } catch (error) {
    errorMessage.value = getProductAdminErrorMessage(error);
  } finally {
    saving.value = false;
  }
}

async function uploadCompanyProductImage(event: Event, target: 'product' | 'category'): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  clearMessages();
  uploading.value = true;
  try {
    const formData = new FormData();
    formData.append('image', file);
    const uploadedImage = await $fetch<{ url: string }>('/api/admin/media', {
      method: 'POST',
      body: formData,
    });
    if (target === 'category') {
      categoryForm.coverImage = uploadedImage.url;
    } else {
      productForm.images.push({ url: uploadedImage.url, altZh: productForm.nameZh, altEn: productForm.nameEn });
    }
    statusMessage.value = '图片已上传。';
  } catch (error) {
    errorMessage.value = getProductAdminErrorMessage(error);
  } finally {
    uploading.value = false;
    input.value = '';
  }
}

function addCompanyCategorySpecTemplateField(): void {
  categoryForm.specTemplate.push({
    labelZh: '',
    labelEn: '',
    unit: '',
    placeholderZh: '',
    placeholderEn: '',
  });
}

function applyCategorySpecTemplateToProduct(): void {
  const template = selectedProductCategory.value?.specTemplate || [];
  if (!template.length) return;
  const existingKeys = new Set(
    productForm.specifications.flatMap((item) => [item.labelZh.trim(), item.labelEn.trim()].filter(Boolean)),
  );
  for (const field of template) {
    if (existingKeys.has(field.labelZh.trim()) || (field.labelEn && existingKeys.has(field.labelEn.trim()))) {
      continue;
    }
    productForm.specifications.push({
      labelZh: field.labelZh,
      labelEn: field.labelEn,
      value: '',
      unit: field.unit,
    });
  }
}

function getSpecificationValuePlaceholder(specification: CompanyProductSpecification): string {
  const template = selectedProductCategory.value?.specTemplate || [];
  const matched = template.find(
    (field) =>
      (field.labelZh && field.labelZh === specification.labelZh)
      || (field.labelEn && field.labelEn === specification.labelEn),
  );
  return matched?.placeholderZh || '参数值';
}

watch(
  () => productForm.categoryId,
  (newCategoryId, previousCategoryId) => {
    if (!isCreatingProduct.value || !newCategoryId || newCategoryId === previousCategoryId) return;
    const hasAnyValue = productForm.specifications.some((item) => item.value.trim() !== '');
    if (hasAnyValue) return;
    const nextCategory = categories.value.find((category) => category.id === newCategoryId);
    productForm.specifications = buildSpecificationsFromCategoryTemplate(nextCategory);
  },
);

function addCompanyProductSpecification(): void {
  productForm.specifications.push({ labelZh: '', labelEn: '', value: '', unit: '' });
}

function removeCompanyProductImage(index: number): void {
  productForm.images.splice(index, 1);
}

onMounted(refreshCompanyProductAdminCatalog);
</script>

<template>
  <section class="product-admin-catalog">
    <p v-if="errorMessage" class="product-admin-error product-admin-toast">{{ errorMessage }}</p>
    <p v-else-if="statusMessage" class="product-admin-success product-admin-toast">{{ statusMessage }}</p>
    <p v-if="loading" class="product-admin-loading">正在读取产品资料…</p>

    <nav class="product-admin-tabs" aria-label="产品内容导航">
      <NuxtLink :to="{ name: companyWebsiteAdminPages.products.name }" exact-active-class="is-active">
        产品资料 <span>{{ products.length }}</span>
      </NuxtLink>
      <NuxtLink :to="{ name: companyWebsiteAdminPages.categories.name }" exact-active-class="is-active">
        产品分类 <span>{{ categories.length }}</span>
      </NuxtLink>
    </nav>

    <div v-if="activeCatalogSection === 'categories'" class="product-admin-workspace">
          <aside class="product-admin-list-panel">
            <div class="product-admin-list-panel__heading"><strong>产品分类</strong><button type="button" @click="startNewCompanyProductCategory"><Plus :size="15" /> 新增分类</button></div>
            <div class="product-admin-list-scroll">
              <button v-for="category in categories" :key="category.id" :class="['product-admin-list-item', { 'is-selected': selectedCategoryId === category.id && !isCreatingCategory }]" type="button" @click="editCompanyProductCategory(category)">
                <span>
                  <strong>{{ category.nameZh }}</strong>
                  <span class="product-admin-list-item__meta">
                    <small>{{ category.nameEn || category.slug }}</small>
                    <span :class="getStatusBadgeClass(category.status)">{{ getStatusLabel(category.status) }}</span>
                  </span>
                </span>
                <em>{{ category.productCount }}</em>
              </button>
              <p v-if="!categories.length" class="product-admin-list-empty">还没有分类，新增一个产品分类开始维护产品。</p>
            </div>
          </aside>

          <form v-if="selectedCategory || isCreatingCategory" class="product-admin-editor" @submit.prevent="saveCompanyProductCategory">
            <div class="product-admin-editor__heading"><div><span class="product-admin-kicker">PRODUCT CATEGORY</span><h2>{{ isCreatingCategory ? '新增分类' : '编辑分类' }}</h2></div><button v-if="!isCreatingCategory && selectedCategory" class="product-admin-danger-button" type="button" @click="deleteCompanyProductRecord('category', selectedCategory.id)"><Trash2 :size="15" /> 删除</button></div>
            <div class="product-admin-form-grid">
              <label class="product-admin-field"><span>中文分类名称</span><input v-model="categoryForm.nameZh" required placeholder="例如：公路车轮组"></label>
              <label class="product-admin-field"><span>英文分类名称</span><input v-model="categoryForm.nameEn" required placeholder="例如：Road wheelsets"></label>
              <label class="product-admin-field"><span>网址名称</span><input v-model="categoryForm.slug" :readonly="!isCreatingCategory && selectedCategory?.status !== 'draft'" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required placeholder="例如：road-wheelsets"><small>仅使用小写英文、数字和连字符，发布后保持不变。</small></label>
              <label class="product-admin-field"><span>展示顺序</span><input v-model.number="categoryForm.sortOrder" type="number" min="0"></label>
              <label class="product-admin-field product-admin-field--full"><span>中文分类介绍</span><textarea v-model="categoryForm.descriptionZh" rows="3"></textarea></label>
              <label class="product-admin-field product-admin-field--full"><span>英文分类介绍</span><textarea v-model="categoryForm.descriptionEn" rows="3"></textarea></label>
              <label class="product-admin-field"><span>分类封面图片地址</span><input v-model="categoryForm.coverImage" placeholder="上传图片后自动填写"></label>
              <label class="product-admin-upload-button"><UploadCloud :size="17" /> {{ uploading ? '正在上传…' : '上传分类封面' }}<input type="file" accept="image/jpeg,image/png,image/webp" :disabled="uploading" @change="uploadCompanyProductImage($event, 'category')"></label>
              <label class="product-admin-field"><span>发布状态</span><select v-model="categoryForm.status"><option value="draft">草稿</option><option value="published">已发布</option><option value="archived">已归档</option></select></label>
            </div>
            <section class="product-admin-editor-section">
              <div class="product-admin-editor-section__heading">
                <div><span class="product-admin-kicker">STRUCTURED SPEC TEMPLATE</span><h3>结构化规格字段模板</h3></div>
                <button class="product-admin-secondary-button" type="button" @click="addCompanyCategorySpecTemplateField"><Plus :size="15" /> 添加字段</button>
              </div>
              <p class="product-admin-muted">定义该分类下产品的标准参数字段。新建产品或点击“按分类模板补全参数”时会自动带入，支持随时调整。</p>
              <div v-for="(field, index) in categoryForm.specTemplate" :key="index" class="product-admin-spec-row">
                <input v-model="field.labelZh" aria-label="中文参数名称" placeholder="中文参数名">
                <input v-model="field.labelEn" aria-label="英文参数名称" placeholder="English label">
                <input v-model="field.placeholderZh" aria-label="填写示例提示" placeholder="填写提示（如：45）">
                <input v-model="field.unit" aria-label="默认单位" placeholder="单位">
                <button class="product-admin-icon-button" type="button" aria-label="删除字段" @click="categoryForm.specTemplate.splice(index, 1)"><Trash2 :size="15" /></button>
              </div>
              <p v-if="!categoryForm.specTemplate.length" class="product-admin-muted">当前分类尚未设置结构化规格模板，可点击右上角“添加字段”。</p>
            </section>
            <div class="product-admin-editor__footer"><span>分类下已有产品时不能直接删除。</span><button class="product-admin-primary-button" type="submit" :disabled="saving"><Save :size="16" /> {{ saving ? '正在保存…' : '保存分类' }}</button></div>
          </form>
          <div v-else class="product-admin-empty-editor"><ImagePlus :size="28" /><h2>选择或新增分类</h2><p>分类用于组织产品目录，并可单独维护中英文介绍。</p></div>
        </div>

    <div v-else class="product-admin-workspace">
          <aside class="product-admin-list-panel">
            <div class="product-admin-list-panel__heading"><strong>产品资料</strong><button type="button" @click="startNewCompanyWebsiteProduct"><Plus :size="15" /> 新增产品</button></div>
            <div class="product-admin-list-toolbar">
              <div class="product-admin-search-box">
                <Search :size="14" aria-hidden="true" />
                <input v-model="productSearchQuery" type="search" aria-label="筛选产品" placeholder="搜索产品名称或型号…">
              </div>
              <div class="product-admin-status-filter" role="group" aria-label="按发布状态筛选">
                <button type="button" :class="{ 'is-active': productStatusFilter === 'all' }" @click="productStatusFilter = 'all'">全部 {{ products.length }}</button>
                <button type="button" :class="{ 'is-active': productStatusFilter === 'published' }" @click="productStatusFilter = 'published'">已发布</button>
                <button type="button" :class="{ 'is-active': productStatusFilter === 'draft' }" @click="productStatusFilter = 'draft'">草稿</button>
              </div>
            </div>
            <div class="product-admin-list-scroll">
              <button v-for="product in filteredProducts" :key="product.id" :class="['product-admin-list-item', { 'is-selected': selectedProductId === product.id && !isCreatingProduct }]" type="button" @click="editCompanyWebsiteProduct(product)">
                <img v-if="product.images[0]?.url" :src="product.images[0].url" :alt="product.images[0].altZh" width="52" height="52">
                <span v-else class="product-admin-list-item__placeholder"><ImagePlus :size="16" /></span>
                <span class="product-admin-list-item__text">
                  <strong>{{ product.nameZh }}</strong>
                  <span class="product-admin-list-item__meta">
                    <small>{{ product.modelNumber || product.slug }}</small>
                    <span :class="getStatusBadgeClass(product.status)">{{ getStatusLabel(product.status) }}</span>
                  </span>
                </span>
              </button>
              <p v-if="!products.length" class="product-admin-list-empty">还没有产品资料，新增产品并上传图片。</p>
              <p v-else-if="!filteredProducts.length" class="product-admin-list-empty">没有匹配当前筛选条件的产品。</p>
            </div>
          </aside>

          <form v-if="selectedProduct || isCreatingProduct" class="product-admin-editor" @submit.prevent="saveCompanyWebsiteProduct">
            <div class="product-admin-editor__heading"><div><span class="product-admin-kicker">PRODUCT CONTENT</span><h2>{{ isCreatingProduct ? '新增产品' : '编辑产品资料' }}</h2></div><button v-if="!isCreatingProduct && selectedProduct" class="product-admin-danger-button" type="button" @click="deleteCompanyProductRecord('product', selectedProduct.id)"><Trash2 :size="15" /> 删除</button></div>
            <div class="product-admin-form-grid">
              <label class="product-admin-field"><span>产品分类</span><select v-model="productForm.categoryId" required><option value="" disabled>选择产品分类</option><option v-for="category in categories" :key="category.id" :value="category.id">{{ category.nameZh }} · {{ category.nameEn }}</option></select></label>
              <label class="product-admin-field"><span>型号</span><input v-model="productForm.modelNumber" placeholder="例如：R3324"></label>
              <label class="product-admin-field"><span>中文产品名称</span><input v-model="productForm.nameZh" required></label>
              <label class="product-admin-field"><span>英文产品名称</span><input v-model="productForm.nameEn" required></label>
              <label class="product-admin-field"><span>产品网址名称</span><input v-model="productForm.slug" :readonly="!isCreatingProduct && selectedProduct?.status !== 'draft'" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required placeholder="例如：r3324-carbon-road-wheelset"><small>产品发布后网址名称不可修改。</small></label>
              <label class="product-admin-field"><span>展示顺序</span><input v-model.number="productForm.sortOrder" type="number" min="0"></label>
              <label class="product-admin-field product-admin-field--full"><span>中文产品简介</span><textarea v-model="productForm.summaryZh" rows="2" required></textarea></label>
              <label class="product-admin-field product-admin-field--full"><span>英文产品简介</span><textarea v-model="productForm.summaryEn" rows="2" required></textarea></label>
              <label class="product-admin-field product-admin-field--full"><span>中文产品详情</span><textarea v-model="productForm.descriptionZh" rows="4"></textarea></label>
              <label class="product-admin-field product-admin-field--full"><span>英文产品详情</span><textarea v-model="productForm.descriptionEn" rows="4"></textarea></label>
              <label class="product-admin-field"><span>中文适用场景</span><textarea v-model="productForm.usageZh" rows="2"></textarea></label>
              <label class="product-admin-field"><span>英文适用场景</span><textarea v-model="productForm.usageEn" rows="2"></textarea></label>
              <label class="product-admin-field"><span>中文定制说明</span><textarea v-model="productForm.customizationZh" rows="2"></textarea></label>
              <label class="product-admin-field"><span>英文定制说明</span><textarea v-model="productForm.customizationEn" rows="2"></textarea></label>
            </div>

            <section class="product-admin-editor-section"><div class="product-admin-editor-section__heading"><div><span class="product-admin-kicker">SPECIFICATIONS</span><h3>技术规格</h3></div><div class="product-admin-editor-section__actions"><button v-if="selectedProductCategory?.specTemplate?.length" class="product-admin-secondary-button" type="button" @click="applyCategorySpecTemplateToProduct"><Layers :size="15" /> 按分类模板补全参数</button><button class="product-admin-secondary-button" type="button" @click="addCompanyProductSpecification"><Plus :size="15" /> 添加参数</button></div></div>
              <p class="product-admin-muted">按型号填写已确认的参数和值，单位单独填写；示例值请在发布前核实。</p>
              <div v-for="(specification, index) in productForm.specifications" :key="index" class="product-admin-spec-row">
                <input v-model="specification.labelZh" aria-label="中文参数名称" placeholder="中文名称">
                <input v-model="specification.labelEn" aria-label="英文参数名称" placeholder="English label">
                <input v-model="specification.value" aria-label="参数值" :placeholder="getSpecificationValuePlaceholder(specification)">
                <input v-model="specification.unit" aria-label="单位" placeholder="单位">
                <button class="product-admin-icon-button" type="button" aria-label="删除参数" @click="productForm.specifications.splice(index, 1)"><Trash2 :size="15" /></button>
              </div>
              <label class="product-admin-field product-admin-field--full product-admin-spec-note"><span>中文规格说明</span><textarea v-model="productForm.specificationNoteZh" rows="2"></textarea></label>
              <label class="product-admin-field product-admin-field--full product-admin-spec-note"><span>英文规格说明</span><textarea v-model="productForm.specificationNoteEn" rows="2"></textarea></label>
            </section>

            <section class="product-admin-editor-section"><div class="product-admin-editor-section__heading"><div><span class="product-admin-kicker">PRODUCT PHOTOS</span><h3>产品图片</h3></div><label class="product-admin-upload-button"><UploadCloud :size="17" /> {{ uploading ? '正在上传…' : '上传图片' }}<input type="file" accept="image/jpeg,image/png,image/webp" :disabled="uploading" @change="uploadCompanyProductImage($event, 'product')"></label></div>
              <p class="product-admin-muted">支持 JPEG、PNG、WebP，单张不超过 12 MB。每张图片填写中英文替代文本。</p>
              <div v-if="productForm.images.length" class="product-admin-image-list"><div v-for="(image, index) in productForm.images" :key="image.url" class="product-admin-image-row"><img :src="image.url" :alt="image.altZh" width="96" height="86"><div><input v-model="image.altZh" aria-label="中文图片替代文本" placeholder="中文图片说明"><input v-model="image.altEn" aria-label="英文图片替代文本" placeholder="English image description"></div><span v-if="index === 0" class="product-admin-image-primary">主图</span><button class="product-admin-icon-button" type="button" aria-label="移除图片" @click="removeCompanyProductImage(index)"><Trash2 :size="15" /></button></div></div>
              <div v-else class="product-admin-upload-empty"><ImagePlus :size="24" /><span>上传至少一张产品图片；发布产品必须包含图片。</span></div>
            </section>

            <section class="product-admin-editor-section"><div class="product-admin-editor-section__heading"><div><span class="product-admin-kicker">SEARCH & PUBLISH</span><h3>搜索展示和发布</h3></div></div>
              <div class="product-admin-form-grid"><label class="product-admin-field"><span>中文搜索标题</span><input v-model="productForm.metaTitleZh" maxlength="180"></label><label class="product-admin-field"><span>英文搜索标题</span><input v-model="productForm.metaTitleEn" maxlength="180"></label><label class="product-admin-field"><span>中文搜索摘要</span><textarea v-model="productForm.metaDescriptionZh" rows="2" maxlength="320"></textarea></label><label class="product-admin-field"><span>英文搜索摘要</span><textarea v-model="productForm.metaDescriptionEn" rows="2" maxlength="320"></textarea></label><label class="product-admin-field"><span>发布状态</span><select v-model="productForm.status"><option value="draft">草稿</option><option value="published">已发布</option><option value="archived">已归档</option></select></label><label class="product-admin-checkbox"><input v-model="productForm.featured" type="checkbox"><span>在官网首页推荐</span></label></div>
            </section>

            <div class="product-admin-editor__footer"><span>发布后会显示在公开分类和产品详情页。</span><button class="product-admin-primary-button" type="submit" :disabled="saving || uploading"><Save :size="16" /> {{ saving ? '正在保存…' : '保存产品' }}</button></div>
          </form>
          <div v-else class="product-admin-empty-editor"><ImagePlus :size="28" /><h2>选择或新增产品</h2><p>创建产品资料、录入型号规格并上传产品图片。</p><button class="product-admin-primary-button" type="button" @click="startNewCompanyWebsiteProduct"><Plus :size="16" /> 新增产品</button></div>
        </div>

  </section>
</template>
