<script setup lang="ts">
import { ArrowLeft, ArrowUpRight, ImagePlus, LogOut, Plus, Save, Trash2, UploadCloud } from '@lucide/vue';
import type {
  CompanyProductAdminCatalogPayload,
  CompanyProductAdminCategory,
  CompanyProductAdminMutation,
  CompanyProductAdminRecord,
  CompanyProductImage,
  CompanyProductSpecification,
} from '~/types/company-product-catalog';

definePageMeta({ layout: false });
useSeoMeta({ title: '产品管理 | 风展红官网', robots: 'noindex, nofollow' });
useHead({ htmlAttrs: { lang: 'zh-CN' } });

const authenticated = ref(false);
const adminConfigured = ref(true);
const username = ref('');
const password = ref('');
const currentAdminAccount = ref<{ id: string; username: string; role: 'owner' | 'admin' }>();
const activePanel = ref<'products' | 'categories' | 'accounts'>('products');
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
    adminConfigured.value = true;
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error && Number(error.statusCode) === 401) {
      authenticated.value = false;
    } else {
      errorMessage.value = getProductAdminErrorMessage(error);
    }
  } finally {
    loading.value = false;
  }
}

async function checkCompanyProductAdminSession(): Promise<void> {
  try {
    const session = await $fetch<{
      authenticated: boolean;
      configured: boolean;
      id: string;
      username: string;
      role: 'owner' | 'admin' | '';
    }>('/api/admin/session');
    adminConfigured.value = session.configured;
    authenticated.value = session.authenticated;
    currentAdminAccount.value = session.authenticated
      ? { id: session.id, username: session.username, role: session.role as 'owner' | 'admin' }
      : undefined;
    if (session.authenticated) await refreshCompanyProductAdminCatalog();
  } catch (error) {
    errorMessage.value = getProductAdminErrorMessage(error);
  }
}

async function loginToCompanyProductAdmin(): Promise<void> {
  clearMessages();
  saving.value = true;
  try {
    const session = await $fetch<{ id: string; username: string; role: 'owner' | 'admin' }>('/api/admin/login', {
      method: 'POST',
      body: { username: username.value, password: password.value },
    });
    password.value = '';
    authenticated.value = true;
    currentAdminAccount.value = session;
    statusMessage.value = '';
    await refreshCompanyProductAdminCatalog();
  } catch (error) {
    errorMessage.value = getProductAdminErrorMessage(error);
  } finally {
    saving.value = false;
  }
}

async function logoutOfCompanyProductAdmin(): Promise<void> {
  clearMessages();
  await $fetch('/api/admin/logout', { method: 'POST' }).catch((error: unknown) => {
    errorMessage.value = getProductAdminErrorMessage(error);
  });
  authenticated.value = false;
  currentAdminAccount.value = undefined;
}

function returnToCompanyWebsiteAdminLoginAfterPasswordChange(): void {
  username.value = currentAdminAccount.value?.username || username.value;
  authenticated.value = false;
  currentAdminAccount.value = undefined;
  activePanel.value = 'products';
  statusMessage.value = '密码已修改，请使用新密码重新登录。';
}

function startNewCompanyProductCategory(): void {
  clearMessages();
  isCreatingCategory.value = true;
  selectedCategoryId.value = '';
  Object.assign(categoryForm, {
    id: '', slug: '', nameZh: '', nameEn: '', descriptionZh: '', descriptionEn: '',
    coverImage: '', sortOrder: categories.value.length * 10, status: 'published',
  });
}

function editCompanyProductCategory(category: CompanyProductAdminCategory): void {
  clearMessages();
  activePanel.value = 'categories';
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
  });
}

function startNewCompanyWebsiteProduct(): void {
  clearMessages();
  isCreatingProduct.value = true;
  selectedProductId.value = '';
  Object.assign(productForm, {
    id: '', categoryId: categories.value[0]?.id || '', slug: '', modelNumber: '',
    nameZh: '', nameEn: '', summaryZh: '', summaryEn: '', descriptionZh: '', descriptionEn: '',
    usageZh: '', usageEn: '', customizationZh: '', customizationEn: '',
    specificationNoteZh: '图册数据为示例参数，实际配置以双方确认的项目规格为准。',
    specificationNoteEn: 'Catalog values are examples. Confirm final specifications for each project.',
    specifications: [], images: [], sortOrder: products.value.length * 10, featured: false,
    status: 'draft', metaTitleZh: '', metaTitleEn: '', metaDescriptionZh: '', metaDescriptionEn: '',
  });
}

function editCompanyWebsiteProduct(product: CompanyProductAdminRecord): void {
  clearMessages();
  activePanel.value = 'products';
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

function addCompanyProductSpecification(): void {
  productForm.specifications.push({ labelZh: '', labelEn: '', value: '', unit: '' });
}

function removeCompanyProductImage(index: number): void {
  productForm.images.splice(index, 1);
}

onMounted(checkCompanyProductAdminSession);
</script>

<template>
  <main class="product-admin-page">
    <section v-if="!authenticated" class="product-admin-login-shell">
      <div class="product-admin-login-brand">
        <img src="/images/fujian-fengzhanhong-company-wordmark.webp" alt="风展红复材" width="720" height="159">
        <p>官网产品管理</p>
      </div>
      <form class="product-admin-login-card" @submit.prevent="loginToCompanyProductAdmin">
        <span class="product-admin-kicker">FENGZHANHONG / CONTENT ADMIN</span>
        <h1>产品后台</h1>
        <p class="product-admin-muted">登录后管理产品分类、型号资料和展示图片。</p>
        <div v-if="!adminConfigured" class="product-admin-warning">
          后台尚未配置管理员账号。请在部署环境设置 NUXT_ADMIN_USERNAME、NUXT_ADMIN_PASSWORD 和 NUXT_ADMIN_SESSION_SECRET。
        </div>
        <label class="product-admin-field">
          <span>管理员账号</span>
          <input v-model="username" autocomplete="username" required>
        </label>
        <label class="product-admin-field">
          <span>密码</span>
          <input v-model="password" type="password" autocomplete="current-password" required>
        </label>
        <p v-if="errorMessage" class="product-admin-error">{{ errorMessage }}</p>
        <p v-else-if="statusMessage" class="product-admin-success">{{ statusMessage }}</p>
        <button class="product-admin-primary-button" type="submit" :disabled="saving || !adminConfigured">
          {{ saving ? '正在登录…' : '登录管理后台' }}
        </button>
        <NuxtLink class="product-admin-back-link" to="/">
          <ArrowLeft :size="15" aria-hidden="true" /> 返回官网
        </NuxtLink>
      </form>
    </section>

    <section v-else class="product-admin-dashboard">
      <header class="product-admin-header">
        <div class="product-admin-header__brand">
          <img src="/images/fujian-fengzhanhong-company-wordmark.webp" alt="风展红复材" width="720" height="159">
          <div><strong>官网内容管理</strong><span>产品目录与分类</span></div>
        </div>
        <div class="product-admin-header__actions">
          <NuxtLink to="/products/" target="_blank">预览产品目录 <ArrowUpRight :size="14" aria-hidden="true" /></NuxtLink>
          <button type="button" @click="logoutOfCompanyProductAdmin"><LogOut :size="15" aria-hidden="true" /> 退出</button>
        </div>
      </header>

      <div class="product-admin-content">
        <div class="product-admin-heading-row">
          <div><span class="product-admin-kicker">CONTENT WORKSPACE</span><h1>产品目录</h1><p>管理分类、中英文产品内容和展示图片。</p></div>
          <div class="product-admin-stats"><span><strong>{{ categories.length }}</strong> 个分类</span><span><strong>{{ products.length }}</strong> 个产品</span></div>
        </div>

        <p v-if="errorMessage" class="product-admin-error product-admin-toast">{{ errorMessage }}</p>
        <p v-else-if="statusMessage" class="product-admin-success product-admin-toast">{{ statusMessage }}</p>
        <p v-if="loading" class="product-admin-loading">正在读取产品资料…</p>

        <div class="product-admin-tabs" role="tablist" aria-label="产品管理模块">
          <button :class="{ 'is-active': activePanel === 'products' }" type="button" role="tab" @click="activePanel = 'products'">产品 <span>{{ products.length }}</span></button>
          <button :class="{ 'is-active': activePanel === 'categories' }" type="button" role="tab" @click="activePanel = 'categories'">分类 <span>{{ categories.length }}</span></button>
          <button :class="{ 'is-active': activePanel === 'accounts' }" type="button" role="tab" @click="activePanel = 'accounts'">账号与安全</button>
        </div>

        <div v-if="activePanel === 'categories'" class="product-admin-workspace">
          <aside class="product-admin-list-panel">
            <div class="product-admin-list-panel__heading"><strong>产品分类</strong><button type="button" @click="startNewCompanyProductCategory"><Plus :size="15" /> 新增分类</button></div>
            <button v-for="category in categories" :key="category.id" :class="['product-admin-list-item', { 'is-selected': selectedCategoryId === category.id && !isCreatingCategory }]" type="button" @click="editCompanyProductCategory(category)">
              <span><strong>{{ category.nameZh }}</strong><small>{{ category.nameEn || category.slug }}</small></span>
              <em>{{ category.productCount }}</em>
            </button>
            <p v-if="!categories.length" class="product-admin-list-empty">还没有分类，新增一个产品分类开始维护产品。</p>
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
            <div class="product-admin-editor__footer"><span>分类下已有产品时不能直接删除。</span><button class="product-admin-primary-button" type="submit" :disabled="saving"><Save :size="16" /> {{ saving ? '正在保存…' : '保存分类' }}</button></div>
          </form>
          <div v-else class="product-admin-empty-editor"><ImagePlus :size="28" /><h2>选择或新增分类</h2><p>分类用于组织产品目录，并可单独维护中英文介绍。</p></div>
        </div>

        <div v-else-if="activePanel === 'products'" class="product-admin-workspace">
          <aside class="product-admin-list-panel">
            <div class="product-admin-list-panel__heading"><strong>产品资料</strong><button type="button" @click="startNewCompanyWebsiteProduct"><Plus :size="15" /> 新增产品</button></div>
            <button v-for="product in products" :key="product.id" :class="['product-admin-list-item', { 'is-selected': selectedProductId === product.id && !isCreatingProduct }]" type="button" @click="editCompanyWebsiteProduct(product)">
              <img v-if="product.images[0]?.url" :src="product.images[0].url" :alt="product.images[0].altZh" width="52" height="52">
              <span v-else class="product-admin-list-item__placeholder"><ImagePlus :size="16" /></span>
              <span class="product-admin-list-item__text"><strong>{{ product.nameZh }}</strong><small>{{ product.modelNumber || product.slug }} · {{ product.status === 'published' ? '已发布' : product.status === 'draft' ? '草稿' : '已归档' }}</small></span>
            </button>
            <p v-if="!products.length" class="product-admin-list-empty">还没有产品资料，新增产品并上传图片。</p>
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

            <section class="product-admin-editor-section"><div class="product-admin-editor-section__heading"><div><span class="product-admin-kicker">SPECIFICATIONS</span><h3>技术规格</h3></div><button class="product-admin-secondary-button" type="button" @click="addCompanyProductSpecification"><Plus :size="15" /> 添加参数</button></div>
              <p class="product-admin-muted">按型号填写已确认的参数和值，单位单独填写；示例值请在发布前核实。</p>
              <div v-for="(specification, index) in productForm.specifications" :key="index" class="product-admin-spec-row">
                <input v-model="specification.labelZh" aria-label="中文参数名称" placeholder="中文名称">
                <input v-model="specification.labelEn" aria-label="英文参数名称" placeholder="English label">
                <input v-model="specification.value" aria-label="参数值" placeholder="参数值">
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

        <CompanyWebsiteAdminAccountManagement
          v-else-if="currentAdminAccount"
          :current-account="currentAdminAccount"
          @password-changed="returnToCompanyWebsiteAdminLoginAfterPasswordChange"
        />
      </div>
    </section>
  </main>
</template>
