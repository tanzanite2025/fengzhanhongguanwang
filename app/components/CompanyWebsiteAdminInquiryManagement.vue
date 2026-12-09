<script setup lang="ts">
import { MessageSquareText, RefreshCw, Save, Search, Trash2 } from '@lucide/vue';
import type {
  CompanyWebsiteAdminInquiryMutation,
  CompanyWebsiteAdminInquiryPayload,
  CompanyWebsiteInquiry,
  CompanyWebsiteInquiryStatus,
} from '~/types/company-product-catalog';

const { authenticated, currentAdminAccount } = useCompanyWebsiteAdminSessionState();
const inquiries = ref<CompanyWebsiteInquiry[]>([]);
const selectedInquiryId = ref('');
const statusFilter = ref<'all' | CompanyWebsiteInquiryStatus>('all');
const searchQuery = ref('');
const loading = ref(false);
const saving = ref(false);
const errorMessage = ref('');
const statusMessage = ref('');

const followUpForm = reactive<{
  status: CompanyWebsiteInquiryStatus;
  adminNote: string;
}>({
  status: 'new',
  adminNote: '',
});

const selectedInquiry = computed(() =>
  inquiries.value.find((item) => item.id === selectedInquiryId.value),
);

const newInquiryCount = computed(() =>
  inquiries.value.filter((item) => item.status === 'new').length,
);

const filteredInquiries = computed(() => {
  const keyword = searchQuery.value.trim().toLowerCase();
  return inquiries.value.filter((item) => {
    if (statusFilter.value !== 'all' && item.status !== statusFilter.value) return false;
    if (!keyword) return true;
    return [
      item.name,
      item.company,
      item.phone,
      item.email,
      item.productInterest,
      item.message,
      item.adminNote,
    ].some((field) => field.toLowerCase().includes(keyword));
  });
});

function formatTimestamp(iso: string): string {
  if (!iso) return '—';
  return iso.replace('T', ' ').slice(0, 19);
}

function getStatusBadgeClass(status: CompanyWebsiteInquiryStatus): string {
  if (status === 'contacted') return 'product-admin-status-badge product-admin-status-badge--published';
  if (status === 'new') return 'product-admin-status-badge product-admin-status-badge--draft';
  return 'product-admin-status-badge product-admin-status-badge--archived';
}

function getStatusLabel(status: CompanyWebsiteInquiryStatus): string {
  if (status === 'new') return '待跟进';
  if (status === 'contacted') return '已联系';
  return '已归档';
}

function clearMessages(): void {
  errorMessage.value = '';
  statusMessage.value = '';
}

function getInquiryAdminErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const responseData = (error as { data?: { statusMessage?: string; message?: string } }).data;
    if (responseData?.statusMessage) return responseData.statusMessage;
    if (responseData?.message) return responseData.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return '操作失败，请稍后重试。';
}

function selectInquiry(item: CompanyWebsiteInquiry): void {
  clearMessages();
  selectedInquiryId.value = item.id;
  followUpForm.status = item.status;
  followUpForm.adminNote = item.adminNote;
}

async function refreshInquiries(): Promise<void> {
  loading.value = true;
  clearMessages();
  try {
    const result = await $fetch<CompanyWebsiteAdminInquiryPayload>('/api/admin/inquiries');
    inquiries.value = result.inquiries;
    if (!selectedInquiry.value && result.inquiries.length > 0) {
      selectInquiry(result.inquiries[0]!);
    } else if (selectedInquiry.value) {
      followUpForm.status = selectedInquiry.value.status;
      followUpForm.adminNote = selectedInquiry.value.adminNote;
    }
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error && Number(error.statusCode) === 401) {
      authenticated.value = false;
      currentAdminAccount.value = undefined;
    } else {
      errorMessage.value = getInquiryAdminErrorMessage(error);
    }
  } finally {
    loading.value = false;
  }
}

async function saveInquiryFollowUp(): Promise<void> {
  if (!selectedInquiry.value) return;
  clearMessages();
  saving.value = true;
  try {
    const payload: CompanyWebsiteAdminInquiryMutation = {
      operation: 'update',
      id: selectedInquiry.value.id,
      status: followUpForm.status,
      adminNote: followUpForm.adminNote,
    };
    const result = await $fetch<CompanyWebsiteAdminInquiryPayload>('/api/admin/inquiries', {
      method: 'POST',
      body: payload,
    });
    inquiries.value = result.inquiries;
    statusMessage.value = '跟进状态与备注已保存。';
  } catch (error) {
    errorMessage.value = getInquiryAdminErrorMessage(error);
  } finally {
    saving.value = false;
  }
}

async function deleteInquiry(id: string): Promise<void> {
  if (!window.confirm('确认永久删除这条客户询盘记录吗？')) return;
  clearMessages();
  saving.value = true;
  try {
    const payload: CompanyWebsiteAdminInquiryMutation = {
      operation: 'delete',
      id,
    };
    const result = await $fetch<CompanyWebsiteAdminInquiryPayload>('/api/admin/inquiries', {
      method: 'POST',
      body: payload,
    });
    inquiries.value = result.inquiries;
    selectedInquiryId.value = result.inquiries[0]?.id || '';
    if (result.inquiries[0]) {
      followUpForm.status = result.inquiries[0].status;
      followUpForm.adminNote = result.inquiries[0].adminNote;
    }
    statusMessage.value = '询盘记录已删除。';
  } catch (error) {
    errorMessage.value = getInquiryAdminErrorMessage(error);
  } finally {
    saving.value = false;
  }
}

onMounted(refreshInquiries);
</script>

<template>
  <section class="product-admin-workbench">
    <div v-if="errorMessage" class="product-admin-error product-admin-toast">{{ errorMessage }}</div>
    <div v-else-if="statusMessage" class="product-admin-success product-admin-toast">{{ statusMessage }}</div>

    <div class="product-admin-split">
      <aside class="product-admin-list" aria-label="客户询盘列表">
        <div class="product-admin-list__header">
          <div>
            <h2>客户询盘</h2>
            <p class="product-admin-muted">共 {{ inquiries.length }} 条 · 待跟进 {{ newInquiryCount }} 条</p>
          </div>
          <button type="button" class="product-admin-secondary-button" :disabled="loading" @click="refreshInquiries">
            <RefreshCw :size="14" :class="{ 'is-spinning': loading }" /> 刷新
          </button>
        </div>

        <div class="product-admin-list-toolbar">
          <div class="product-admin-search-box">
            <Search :size="14" aria-hidden="true" />
            <input v-model="searchQuery" type="search" aria-label="筛选客户询盘" placeholder="搜索姓名、公司、电话、产品…">
          </div>
          <div class="product-admin-status-filter" role="group" aria-label="按跟进状态筛选">
            <button type="button" :class="{ 'is-active': statusFilter === 'all' }" @click="statusFilter = 'all'">
              全部 {{ inquiries.length }}
            </button>
            <button type="button" :class="{ 'is-active': statusFilter === 'new' }" @click="statusFilter = 'new'">
              待跟进
            </button>
            <button type="button" :class="{ 'is-active': statusFilter === 'contacted' }" @click="statusFilter = 'contacted'">
              已联系
            </button>
            <button type="button" :class="{ 'is-active': statusFilter === 'archived' }" @click="statusFilter = 'archived'">
              已归档
            </button>
          </div>
        </div>

        <div class="product-admin-list-scroll">
          <button
            v-for="item in filteredInquiries"
            :key="item.id"
            :class="['product-admin-list-item', { 'is-selected': selectedInquiryId === item.id }]"
            type="button"
            @click="selectInquiry(item)"
          >
            <span class="product-admin-list-item__placeholder">
              <MessageSquareText :size="18" aria-hidden="true" />
            </span>
            <span class="product-admin-list-item__text">
              <strong>{{ item.name }}{{ item.company ? ` · ${item.company}` : '' }}</strong>
              <span class="product-admin-list-item__meta">
                <small>{{ item.productInterest || item.phone || item.email || formatTimestamp(item.createdAt) }}</small>
                <span :class="getStatusBadgeClass(item.status)">{{ getStatusLabel(item.status) }}</span>
              </span>
            </span>
          </button>
          <p v-if="!inquiries.length" class="product-admin-list-empty">
            暂无客户在线询盘，访客在官网弹窗提交合作信息后会实时展示在这里。
          </p>
          <p v-else-if="!filteredInquiries.length" class="product-admin-list-empty">
            没有匹配当前筛选条件的询盘记录。
          </p>
        </div>
      </aside>

      <form v-if="selectedInquiry" class="product-admin-editor" @submit.prevent="saveInquiryFollowUp">
        <div class="product-admin-editor__heading">
          <div>
            <span class="product-admin-kicker">CUSTOMER INQUIRY / {{ selectedInquiry.locale === 'en' ? 'ENGLISH' : '中文站' }}</span>
            <h2>{{ selectedInquiry.name }}{{ selectedInquiry.company ? ` · ${selectedInquiry.company}` : '' }}</h2>
          </div>
          <button
            class="product-admin-danger-button"
            type="button"
            :disabled="saving"
            @click="deleteInquiry(selectedInquiry.id)"
          >
            <Trash2 :size="15" /> 删除
          </button>
        </div>

        <section class="product-admin-editor-section">
          <div class="product-admin-inquiry-meta-grid">
            <div>
              <span>联系电话 / 微信</span>
              <strong>{{ selectedInquiry.phone || '未填写' }}</strong>
            </div>
            <div>
              <span>联系邮箱</span>
              <strong>{{ selectedInquiry.email || '未填写' }}</strong>
            </div>
            <div>
              <span>意向产品 / 型号</span>
              <strong>{{ selectedInquiry.productInterest || '未指定（通用咨询）' }}</strong>
            </div>
            <div>
              <span>提交时间 / 来源 IP</span>
              <strong>{{ formatTimestamp(selectedInquiry.createdAt) }} · {{ selectedInquiry.clientIp || 'unknown' }}</strong>
            </div>
            <div v-if="selectedInquiry.sourcePage" class="product-admin-field--full">
              <span>提交页面路径</span>
              <strong>{{ selectedInquiry.sourcePage }}</strong>
            </div>
          </div>

          <div class="product-admin-inquiry-message">
            <span>客户需求内容</span>
            <p>{{ selectedInquiry.message }}</p>
          </div>
        </section>

        <section class="product-admin-editor-section">
          <div class="product-admin-form-grid">
            <label class="product-admin-field">
              <span>跟进状态</span>
              <select v-model="followUpForm.status">
                <option value="new">待跟进</option>
                <option value="contacted">已联系</option>
                <option value="archived">已归档</option>
              </select>
            </label>
            <div class="product-admin-field">
              <span>最近更新时间</span>
              <input :value="formatTimestamp(selectedInquiry.updatedAt)" disabled>
            </div>
            <label class="product-admin-field product-admin-field--full">
              <span>内部跟进备注</span>
              <textarea
                v-model="followUpForm.adminNote"
                rows="3"
                maxlength="1000"
                placeholder="记录沟通进展、已报价格、寄样单号等内部备注…"
              />
            </label>
          </div>
        </section>

        <div class="product-admin-editor__footer">
          <button class="product-admin-primary-button" type="submit" :disabled="saving">
            <Save :size="16" /> {{ saving ? '正在保存…' : '保存跟进记录' }}
          </button>
        </div>
      </form>

      <div v-else class="product-admin-empty-editor">
        <MessageSquareText :size="36" :stroke-width="1.4" aria-hidden="true" />
        <h2>{{ loading ? '正在加载客户询盘…' : '暂无或未选中询盘记录' }}</h2>
        <p>当访客在官网点击“咨询这款产品”或联系弹窗提交合作意向后，可在左侧列表查看详情并记录跟进进度。</p>
      </div>
    </div>
  </section>
</template>
