<script setup lang="ts">
import { Download, ExternalLink, FileText, Plus, Save, Search, Trash2, UploadCloud } from '@lucide/vue';
import type {
  CompanyWebsiteAdminDocument,
  CompanyWebsiteAdminDocumentMutation,
  CompanyWebsiteAdminDocumentPayload,
} from '~/types/company-product-catalog';

const { authenticated, currentAdminAccount } = useCompanyWebsiteAdminSessionState();
const documents = ref<CompanyWebsiteAdminDocument[]>([]);
const selectedDocumentId = ref('');
const isCreatingDocument = ref(false);
const loading = ref(false);
const saving = ref(false);
const uploading = ref(false);
const errorMessage = ref('');
const statusMessage = ref('');
const searchQuery = ref('');
const statusFilter = ref<'all' | 'published' | 'draft'>('all');

const documentForm = reactive({
  id: '',
  slug: '',
  titleZh: '',
  titleEn: '',
  descriptionZh: '',
  descriptionEn: '',
  categoryLabelZh: '产品图册',
  categoryLabelEn: 'Product Catalog',
  version: '',
  fileUrl: '',
  fileName: '',
  fileSize: 0,
  sortOrder: 0,
  status: 'draft' as 'draft' | 'published' | 'archived',
});

const selectedDocument = computed(() =>
  documents.value.find((doc) => doc.id === selectedDocumentId.value),
);

const filteredDocuments = computed(() => {
  const keyword = searchQuery.value.trim().toLowerCase();
  return documents.value.filter((doc) => {
    if (statusFilter.value !== 'all' && doc.status !== statusFilter.value) return false;
    if (!keyword) return true;
    return [doc.titleZh, doc.titleEn, doc.slug, doc.categoryLabelZh, doc.version, doc.fileName]
      .some((field) => field.toLowerCase().includes(keyword));
  });
});

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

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
  errorMessage.value = '';
  statusMessage.value = '';
}

function getDocumentAdminErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const responseData = (error as { data?: { statusMessage?: string; message?: string } }).data;
    if (responseData?.statusMessage) return responseData.statusMessage;
    if (responseData?.message) return responseData.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return '操作失败，请稍后重试。';
}

async function refreshAdminDocuments(): Promise<void> {
  loading.value = true;
  try {
    const result = await $fetch<CompanyWebsiteAdminDocumentPayload>('/api/admin/documents');
    documents.value = result.documents;
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error && Number(error.statusCode) === 401) {
      authenticated.value = false;
      currentAdminAccount.value = undefined;
    } else {
      errorMessage.value = getDocumentAdminErrorMessage(error);
    }
  } finally {
    loading.value = false;
  }
}

function startNewDocument(): void {
  clearMessages();
  isCreatingDocument.value = true;
  selectedDocumentId.value = '';
  Object.assign(documentForm, {
    id: '',
    slug: '',
    titleZh: '',
    titleEn: '',
    descriptionZh: '',
    descriptionEn: '',
    categoryLabelZh: '产品图册',
    categoryLabelEn: 'Product Catalog',
    version: '',
    fileUrl: '',
    fileName: '',
    fileSize: 0,
    sortOrder: documents.value.length * 10,
    status: 'draft',
  });
}

function editDocument(doc: CompanyWebsiteAdminDocument): void {
  clearMessages();
  isCreatingDocument.value = false;
  selectedDocumentId.value = doc.id;
  Object.assign(documentForm, { ...doc });
}

async function uploadPdfDocument(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  clearMessages();
  uploading.value = true;
  try {
    const formData = new FormData();
    formData.append('file', file);
    const uploaded = await $fetch<{ url: string; fileName: string; fileSize: number }>(
      '/api/admin/documents/upload',
      { method: 'POST', body: formData },
    );
    documentForm.fileUrl = uploaded.url;
    documentForm.fileName = uploaded.fileName;
    documentForm.fileSize = uploaded.fileSize;
    if (!documentForm.titleZh) {
      documentForm.titleZh = uploaded.fileName.replace(/\.pdf$/i, '');
    }
    statusMessage.value = 'PDF 文件已上传，请核对资料信息并保存。';
  } catch (error) {
    errorMessage.value = getDocumentAdminErrorMessage(error);
  } finally {
    uploading.value = false;
    input.value = '';
  }
}

async function saveDocument(): Promise<void> {
  clearMessages();
  saving.value = true;
  try {
    const payload: CompanyWebsiteAdminDocumentMutation = {
      operation: isCreatingDocument.value ? 'create' : 'update',
      id: documentForm.id || undefined,
      values: {
        slug: documentForm.slug,
        titleZh: documentForm.titleZh,
        titleEn: documentForm.titleEn,
        descriptionZh: documentForm.descriptionZh,
        descriptionEn: documentForm.descriptionEn,
        categoryLabelZh: documentForm.categoryLabelZh,
        categoryLabelEn: documentForm.categoryLabelEn,
        version: documentForm.version,
        fileUrl: documentForm.fileUrl,
        fileName: documentForm.fileName,
        fileSize: documentForm.fileSize,
        sortOrder: documentForm.sortOrder,
        status: documentForm.status,
      },
    };
    const result = await $fetch<CompanyWebsiteAdminDocumentPayload>('/api/admin/documents', {
      method: 'POST',
      body: payload,
    });
    documents.value = result.documents;
    const matched = result.documents.find((doc) => doc.slug === documentForm.slug);
    if (matched) editDocument(matched);
    isCreatingDocument.value = false;
    statusMessage.value = '资料已保存。';
  } catch (error) {
    errorMessage.value = getDocumentAdminErrorMessage(error);
  } finally {
    saving.value = false;
  }
}

async function deleteDocument(id: string): Promise<void> {
  if (!window.confirm('确认删除这份 PDF 资料？删除后前台将不再显示。')) return;
  clearMessages();
  saving.value = true;
  try {
    const result = await $fetch<CompanyWebsiteAdminDocumentPayload>('/api/admin/documents', {
      method: 'POST',
      body: { operation: 'delete', id },
    });
    documents.value = result.documents;
    if (selectedDocumentId.value === id) startNewDocument();
    statusMessage.value = '资料已删除。';
  } catch (error) {
    errorMessage.value = getDocumentAdminErrorMessage(error);
  } finally {
    saving.value = false;
  }
}

onMounted(refreshAdminDocuments);
</script>

<template>
  <section class="product-admin-catalog">
    <p v-if="errorMessage" class="product-admin-error product-admin-toast">{{ errorMessage }}</p>
    <p v-else-if="statusMessage" class="product-admin-success product-admin-toast">{{ statusMessage }}</p>
    <p v-if="loading" class="product-admin-loading">正在读取资料下载列表…</p>

    <div class="product-admin-workspace">
      <aside class="product-admin-list-panel">
        <div class="product-admin-list-panel__heading">
          <strong>PDF 图册资料</strong>
          <button type="button" @click="startNewDocument">
            <Plus :size="15" /> 新增资料
          </button>
        </div>

        <div class="product-admin-list-toolbar">
          <div class="product-admin-search-box">
            <Search :size="14" aria-hidden="true" />
            <input v-model="searchQuery" type="search" aria-label="筛选资料" placeholder="搜索资料名称、版本或文件名…">
          </div>
          <div class="product-admin-status-filter" role="group" aria-label="按发布状态筛选">
            <button type="button" :class="{ 'is-active': statusFilter === 'all' }" @click="statusFilter = 'all'">
              全部 {{ documents.length }}
            </button>
            <button type="button" :class="{ 'is-active': statusFilter === 'published' }" @click="statusFilter = 'published'">
              已发布
            </button>
            <button type="button" :class="{ 'is-active': statusFilter === 'draft' }" @click="statusFilter = 'draft'">
              草稿
            </button>
          </div>
        </div>

        <div class="product-admin-list-scroll">
          <button
            v-for="doc in filteredDocuments"
            :key="doc.id"
            :class="['product-admin-list-item', { 'is-selected': selectedDocumentId === doc.id && !isCreatingDocument }]"
            type="button"
            @click="editDocument(doc)"
          >
            <span class="product-admin-list-item__placeholder">
              <FileText :size="18" aria-hidden="true" />
            </span>
            <span class="product-admin-list-item__text">
              <strong>{{ doc.titleZh }}</strong>
              <span class="product-admin-list-item__meta">
                <small>{{ doc.version || formatFileSize(doc.fileSize) }}</small>
                <span :class="getStatusBadgeClass(doc.status)">{{ getStatusLabel(doc.status) }}</span>
              </span>
            </span>
          </button>
          <p v-if="!documents.length" class="product-admin-list-empty">
            尚未上传任何 PDF 图册，点击右上角“新增资料”上传。
          </p>
          <p v-else-if="!filteredDocuments.length" class="product-admin-list-empty">
            没有匹配当前筛选条件的资料。
          </p>
        </div>
      </aside>

      <form v-if="selectedDocument || isCreatingDocument" class="product-admin-editor" @submit.prevent="saveDocument">
        <div class="product-admin-editor__heading">
          <div>
            <span class="product-admin-kicker">DOWNLOAD CENTER / PDF</span>
            <h2>{{ isCreatingDocument ? '上传新 PDF 资料' : '编辑资料信息' }}</h2>
          </div>
          <button
            v-if="!isCreatingDocument && selectedDocument"
            class="product-admin-danger-button"
            type="button"
            @click="deleteDocument(selectedDocument.id)"
          >
            <Trash2 :size="15" /> 删除
          </button>
        </div>

        <section class="product-admin-editor-section product-admin-document-upload-box">
          <div class="product-admin-editor-section__heading">
            <div>
              <span class="product-admin-kicker">PDF FILE</span>
              <h3>PDF 图册文件</h3>
            </div>
            <label class="product-admin-upload-button">
              <UploadCloud :size="17" />
              {{ uploading ? '正在上传 PDF…' : documentForm.fileUrl ? '重新上传替换 PDF' : '选择并上传 PDF' }}
              <input type="file" accept="application/pdf,.pdf" :disabled="uploading" @change="uploadPdfDocument">
            </label>
          </div>
          <p class="product-admin-muted">支持直接上传由 HTML 导出的高清产品画册 PDF（单文件最大 50 MB）。前后台共用同一数据源。</p>

          <div v-if="documentForm.fileUrl" class="product-admin-document-file-card">
            <div class="product-admin-document-file-card__info">
              <FileText :size="20" aria-hidden="true" />
              <div>
                <strong>{{ documentForm.fileName || '已上传 PDF 文件' }}</strong>
                <small>{{ formatFileSize(documentForm.fileSize) }} · {{ documentForm.fileUrl }}</small>
              </div>
            </div>
            <div class="product-admin-document-file-card__actions">
              <a
                class="product-admin-secondary-button"
                :href="documentForm.fileUrl"
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink :size="14" /> 在线预览
              </a>
              <a
                class="product-admin-secondary-button"
                :href="`${documentForm.fileUrl}?download=1&name=${encodeURIComponent(documentForm.fileName || documentForm.titleZh)}`"
              >
                <Download :size="14" /> 下载测试
              </a>
            </div>
          </div>
          <div v-else class="product-admin-upload-empty">
            <FileText :size="24" />
            <span>请先上传 PDF 文件；发布资料前必须包含有效 PDF。</span>
          </div>
        </section>

        <div class="product-admin-form-grid" style="margin-top: 22px;">
          <label class="product-admin-field">
            <span>中文资料名称</span>
            <input v-model="documentForm.titleZh" required placeholder="例如：2026 碳纤维车圈产品截型图册">
          </label>
          <label class="product-admin-field">
            <span>英文资料名称</span>
            <input v-model="documentForm.titleEn" required placeholder="例如：2026 Carbon Fiber Rims Catalog">
          </label>
          <label class="product-admin-field">
            <span>网址名称（Slug）</span>
            <input
              v-model="documentForm.slug"
              :readonly="!isCreatingDocument && selectedDocument?.status !== 'draft'"
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              required
              placeholder="例如：2026-carbon-rims-catalog"
            >
            <small>仅使用小写英文、数字和连字符，发布后保持不变。</small>
          </label>
          <label class="product-admin-field">
            <span>版本标识</span>
            <input v-model="documentForm.version" placeholder="例如：2026.1 / Rev A">
          </label>
          <label class="product-admin-field">
            <span>中文资料标签</span>
            <input v-model="documentForm.categoryLabelZh" placeholder="例如：碳纤维车圈 / 综合画册">
          </label>
          <label class="product-admin-field">
            <span>英文资料标签</span>
            <input v-model="documentForm.categoryLabelEn" placeholder="例如：Carbon Rims / General Catalog">
          </label>
          <label class="product-admin-field product-admin-field--full">
            <span>中文资料说明</span>
            <textarea v-model="documentForm.descriptionZh" rows="3" placeholder="简述本份 PDF 图册包含的产品型号、适用场景及参数范围…"></textarea>
          </label>
          <label class="product-admin-field product-admin-field--full">
            <span>英文资料说明</span>
            <textarea v-model="documentForm.descriptionEn" rows="3" placeholder="Describe included product series, specifications, and target applications…"></textarea>
          </label>
          <label class="product-admin-field">
            <span>展示顺序</span>
            <input v-model.number="documentForm.sortOrder" type="number" min="0">
          </label>
          <label class="product-admin-field">
            <span>发布状态</span>
            <select v-model="documentForm.status">
              <option value="draft">草稿（仅后台可见）</option>
              <option value="published">已发布（前台开放下载）</option>
              <option value="archived">已归档</option>
            </select>
          </label>
        </div>

        <div class="product-admin-editor__footer">
          <span>状态设为“已发布”后，前台「资料下载」中心会立即同步展示同一份 PDF。</span>
          <button class="product-admin-primary-button" type="submit" :disabled="saving || uploading">
            <Save :size="16" /> {{ saving ? '正在保存…' : '保存资料' }}
          </button>
        </div>
      </form>

      <div v-else class="product-admin-empty-editor">
        <FileText :size="28" />
        <h2>选择或上传 PDF 资料</h2>
        <p>在这里上传产品 HTML 转换后的 PDF 图册，保存并发布后即同步展示到官网下载中心。</p>
        <button class="product-admin-primary-button" type="button" @click="startNewDocument">
          <Plus :size="16" /> 新增 PDF 资料
        </button>
      </div>
    </div>
  </section>
</template>
