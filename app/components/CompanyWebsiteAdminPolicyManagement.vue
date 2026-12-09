<script setup lang="ts">
import { ExternalLink, Plus, Save, ScrollText, Search, Trash2 } from '@lucide/vue';
import { getCompanyWebsitePublicPolicyPath } from '#shared/company-website-public-route-paths';
import type {
  CompanyWebsiteAdminPolicy,
  CompanyWebsiteAdminPolicyMutation,
  CompanyWebsiteAdminPolicyPayload,
} from '~/types/company-product-catalog';

const { authenticated, currentAdminAccount } = useCompanyWebsiteAdminSessionState();
const policies = ref<CompanyWebsiteAdminPolicy[]>([]);
const selectedPolicyId = ref('');
const isCreatingPolicy = ref(false);
const loading = ref(false);
const saving = ref(false);
const errorMessage = ref('');
const statusMessage = ref('');
const searchQuery = ref('');
const statusFilter = ref<'all' | 'published' | 'draft'>('all');

const policyForm = reactive({
  id: '',
  slug: '',
  titleZh: '',
  titleEn: '',
  summaryZh: '',
  summaryEn: '',
  contentZh: '',
  contentEn: '',
  version: 'v1.0',
  effectiveDate: new Date().toISOString().slice(0, 10),
  sortOrder: 0,
  status: 'draft' as 'draft' | 'published' | 'archived',
});

const selectedPolicy = computed(() =>
  policies.value.find((policy) => policy.id === selectedPolicyId.value),
);

const filteredPolicies = computed(() => {
  const keyword = searchQuery.value.trim().toLowerCase();
  return policies.value.filter((policy) => {
    if (statusFilter.value !== 'all' && policy.status !== statusFilter.value) return false;
    if (!keyword) return true;
    return [policy.titleZh, policy.titleEn, policy.slug, policy.version]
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
  errorMessage.value = '';
  statusMessage.value = '';
}

function getPolicyAdminErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const responseData = (error as { data?: { statusMessage?: string; message?: string } }).data;
    if (responseData?.statusMessage) return responseData.statusMessage;
    if (responseData?.message) return responseData.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return '操作失败，请稍后重试。';
}

async function refreshAdminPolicies(): Promise<void> {
  loading.value = true;
  try {
    const result = await $fetch<CompanyWebsiteAdminPolicyPayload>('/api/admin/policies');
    policies.value = result.policies;
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error && Number(error.statusCode) === 401) {
      authenticated.value = false;
      currentAdminAccount.value = undefined;
    } else {
      errorMessage.value = getPolicyAdminErrorMessage(error);
    }
  } finally {
    loading.value = false;
  }
}

function startNewPolicy(): void {
  clearMessages();
  isCreatingPolicy.value = true;
  selectedPolicyId.value = '';
  Object.assign(policyForm, {
    id: '',
    slug: '',
    titleZh: '',
    titleEn: '',
    summaryZh: '',
    summaryEn: '',
    contentZh: '',
    contentEn: '',
    version: 'v1.0',
    effectiveDate: new Date().toISOString().slice(0, 10),
    sortOrder: (policies.value.length + 1) * 10,
    status: 'draft',
  });
}

function editPolicy(policy: CompanyWebsiteAdminPolicy): void {
  clearMessages();
  isCreatingPolicy.value = false;
  selectedPolicyId.value = policy.id;
  Object.assign(policyForm, { ...policy });
}

async function savePolicy(): Promise<void> {
  clearMessages();
  saving.value = true;
  try {
    const payload: CompanyWebsiteAdminPolicyMutation = {
      operation: isCreatingPolicy.value ? 'create' : 'update',
      id: isCreatingPolicy.value ? undefined : policyForm.id,
      values: {
        slug: policyForm.slug,
        titleZh: policyForm.titleZh,
        titleEn: policyForm.titleEn,
        summaryZh: policyForm.summaryZh,
        summaryEn: policyForm.summaryEn,
        contentZh: policyForm.contentZh,
        contentEn: policyForm.contentEn,
        version: policyForm.version,
        effectiveDate: policyForm.effectiveDate,
        sortOrder: Number(policyForm.sortOrder) || 0,
        status: policyForm.status,
      },
    };
    const result = await $fetch<CompanyWebsiteAdminPolicyPayload>('/api/admin/policies', {
      method: 'POST',
      body: payload,
    });
    policies.value = result.policies;

    const saved = result.policies.find((item) => item.slug === policyForm.slug);
    if (saved) {
      editPolicy(saved);
    }
    statusMessage.value = '政策文档已保存并同步到前台。';
  } catch (error) {
    errorMessage.value = getPolicyAdminErrorMessage(error);
  } finally {
    saving.value = false;
  }
}

async function deletePolicy(id: string): Promise<void> {
  clearMessages();
  saving.value = true;
  try {
    const result = await $fetch<CompanyWebsiteAdminPolicyPayload>('/api/admin/policies', {
      method: 'POST',
      body: { operation: 'delete', id },
    });
    policies.value = result.policies;
    selectedPolicyId.value = '';
    isCreatingPolicy.value = false;
    statusMessage.value = '政策文档已删除。';
  } catch (error) {
    errorMessage.value = getPolicyAdminErrorMessage(error);
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  await refreshAdminPolicies();
  if (policies.value[0]) {
    editPolicy(policies.value[0]);
  }
});
</script>

<template>
  <section class="product-admin-panel">
    <p v-if="errorMessage" class="product-admin-error product-admin-toast">{{ errorMessage }}</p>
    <p v-if="statusMessage" class="product-admin-success product-admin-toast">{{ statusMessage }}</p>

    <div class="product-admin-grid">
      <aside class="product-admin-list" aria-label="政策文档列表">
        <div class="product-admin-list__header">
          <strong>政策文档目录</strong>
          <button type="button" @click="startNewPolicy">
            <Plus :size="15" /> 新增政策
          </button>
        </div>

        <div class="product-admin-list-toolbar">
          <div class="product-admin-search-box">
            <Search :size="14" aria-hidden="true" />
            <input v-model="searchQuery" type="search" aria-label="筛选政策文档" placeholder="搜索政策名称或标识…">
          </div>
          <div class="product-admin-status-filter" role="group" aria-label="按发布状态筛选">
            <button type="button" :class="{ 'is-active': statusFilter === 'all' }" @click="statusFilter = 'all'">
              全部 {{ policies.length }}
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
            v-for="policy in filteredPolicies"
            :key="policy.id"
            :class="['product-admin-list-item', { 'is-selected': selectedPolicyId === policy.id && !isCreatingPolicy }]"
            type="button"
            @click="editPolicy(policy)"
          >
            <span class="product-admin-list-item__placeholder">
              <ScrollText :size="18" aria-hidden="true" />
            </span>
            <span class="product-admin-list-item__text">
              <strong>{{ policy.titleZh }}</strong>
              <span class="product-admin-list-item__meta">
                <small>{{ policy.version }} · {{ policy.effectiveDate }}</small>
                <span :class="getStatusBadgeClass(policy.status)">{{ getStatusLabel(policy.status) }}</span>
              </span>
            </span>
          </button>
          <p v-if="!policies.length && !loading" class="product-admin-list-empty">
            暂无政策文档，点击右上角“新增政策”添加。
          </p>
          <p v-else-if="policies.length && !filteredPolicies.length" class="product-admin-list-empty">
            没有匹配当前筛选条件的政策文档。
          </p>
        </div>
      </aside>

      <form v-if="selectedPolicy || isCreatingPolicy" class="product-admin-editor" @submit.prevent="savePolicy">
        <div class="product-admin-editor__heading">
          <div>
            <span class="product-admin-kicker">POLICY & COMPLIANCE</span>
            <h2>{{ isCreatingPolicy ? '新增政策文档' : '编辑政策内容' }}</h2>
          </div>
          <div style="display: flex; gap: 10px; align-items: center;">
            <NuxtLink
              v-if="!isCreatingPolicy && selectedPolicy?.status === 'published'"
              class="product-admin-secondary-button"
              :to="getCompanyWebsitePublicPolicyPath('zh-CN', selectedPolicy.slug)"
              target="_blank"
            >
              中文预览 <ExternalLink :size="14" />
            </NuxtLink>
            <NuxtLink
              v-if="!isCreatingPolicy && selectedPolicy?.status === 'published'"
              class="product-admin-secondary-button"
              :to="getCompanyWebsitePublicPolicyPath('en', selectedPolicy.slug)"
              target="_blank"
            >
              英文预览 <ExternalLink :size="14" />
            </NuxtLink>
            <button
              v-if="!isCreatingPolicy && selectedPolicy"
              class="product-admin-danger-button"
              type="button"
              :disabled="saving"
              @click="deletePolicy(selectedPolicy.id)"
            >
              <Trash2 :size="15" /> 删除
            </button>
          </div>
        </div>

        <div class="product-admin-form-grid">
          <label class="product-admin-field">
            <span>中文政策标题</span>
            <input v-model="policyForm.titleZh" required placeholder="例如：Cookie 政策">
          </label>
          <label class="product-admin-field">
            <span>英文政策标题</span>
            <input v-model="policyForm.titleEn" required placeholder="例如：Cookie Policy">
          </label>
          <label class="product-admin-field">
            <span>网址标识（Slug）</span>
            <input
              v-model="policyForm.slug"
              :readonly="!isCreatingPolicy && selectedPolicy?.status !== 'draft'"
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              required
              placeholder="例如：cookie-policy"
            >
            <small>仅使用小写英文、数字和短横线；发布后如需更改请先切回草稿。</small>
          </label>
          <label class="product-admin-field">
            <span>版本号</span>
            <input v-model="policyForm.version" required placeholder="例如：v1.0">
          </label>
          <label class="product-admin-field">
            <span>生效日期</span>
            <input v-model="policyForm.effectiveDate" type="date" required>
          </label>
          <label class="product-admin-field">
            <span>展示顺序</span>
            <input v-model.number="policyForm.sortOrder" type="number" min="0">
          </label>
          <label class="product-admin-field">
            <span>发布状态</span>
            <select v-model="policyForm.status">
              <option value="draft">草稿（仅后台可见）</option>
              <option value="published">已发布（展示在官网页脚与政策中心）</option>
              <option value="archived">已归档</option>
            </select>
          </label>
          <div />

          <label class="product-admin-field product-admin-field--full">
            <span>中文一句话摘要</span>
            <input v-model="policyForm.summaryZh" placeholder="简要说明该政策覆盖的核心内容（展示在政策中心卡片与 SEO 描述中）">
          </label>
          <label class="product-admin-field product-admin-field--full">
            <span>英文一句话摘要</span>
            <input v-model="policyForm.summaryEn" placeholder="Short summary displayed in the Policy Center and metadata">
          </label>

          <label class="product-admin-field product-admin-field--full">
            <span>中文正文（支持 ## 小标题、空行分段与 - 列表项）</span>
            <textarea
              v-model="policyForm.contentZh"
              rows="12"
              required
              placeholder="## 1. 章节标题&#10;&#10;正文段落内容…&#10;- 列表要点一&#10;- 列表要点二"
            ></textarea>
          </label>
          <label class="product-admin-field product-admin-field--full">
            <span>英文正文（支持 ## Heading、空行分段与 - 列表项）</span>
            <textarea
              v-model="policyForm.contentEn"
              rows="12"
              required
              placeholder="## 1. Section Title&#10;&#10;Paragraph content…&#10;- Bullet one&#10;- Bullet two"
            ></textarea>
          </label>
        </div>

        <div class="product-admin-editor__footer">
          <span>状态设为“已发布”后，官网页脚“政策与合规”专栏及 `/policy/` 页面会同步更新。</span>
          <button class="product-admin-primary-button" type="submit" :disabled="saving">
            <Save :size="16" /> {{ saving ? '正在保存…' : '保存政策文档' }}
          </button>
        </div>
      </form>

      <div v-else class="product-admin-empty-editor">
        <ScrollText :size="28" />
        <h2>选择或新建政策文档</h2>
        <p>内置 Cookie 政策、隐私政策与使用条款等基础模板，也可按需要随时新增其他合规文件。</p>
        <button class="product-admin-primary-button" type="button" @click="startNewPolicy">
          <Plus :size="16" /> 新增政策文档
        </button>
      </div>
    </div>
  </section>
</template>
