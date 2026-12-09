<script setup lang="ts">
import { ArrowUpRight, FileDown, FolderTree, MessageSquareText, Package, ScrollText, Share2, ShieldCheck } from '@lucide/vue';
import {
  companyWebsiteAdminNavigationGroups,
  companyWebsiteAdminPages,
} from '~/data/company-website-admin-navigation';
import type {
  CompanyProductAdminCatalogPayload,
  CompanyWebsiteAdminDocumentPayload,
  CompanyWebsiteAdminInquiryPayload,
} from '~/types/company-product-catalog';

definePageMeta({ layout: 'company-website-admin' });

const { authenticated, currentAdminAccount } = useCompanyWebsiteAdminSessionState();
const loadingStats = ref(false);
const statsError = ref('');
const catalogStats = reactive({
  totalProducts: 0,
  publishedProducts: 0,
  draftProducts: 0,
  totalCategories: 0,
  publishedDocuments: 0,
  newInquiries: 0,
});

const cardIcons = {
  [companyWebsiteAdminPages.products.name]: Package,
  [companyWebsiteAdminPages.categories.name]: FolderTree,
  [companyWebsiteAdminPages.downloads.name]: FileDown,
  [companyWebsiteAdminPages.inquiries.name]: MessageSquareText,
  [companyWebsiteAdminPages.policies.name]: ScrollText,
  [companyWebsiteAdminPages.settings.name]: Share2,
  [companyWebsiteAdminPages.accounts.name]: ShieldCheck,
} as const;

async function loadOverviewStatistics(): Promise<void> {
  if (!authenticated.value) return;
  loadingStats.value = true;
  statsError.value = '';
  try {
    const [catalogResult, documentResult, inquiryResult] = await Promise.all([
      $fetch<CompanyProductAdminCatalogPayload>('/api/admin/catalog'),
      $fetch<CompanyWebsiteAdminDocumentPayload>('/api/admin/documents'),
      $fetch<CompanyWebsiteAdminInquiryPayload>('/api/admin/inquiries'),
    ]);
    catalogStats.totalProducts = catalogResult.products.length;
    catalogStats.publishedProducts = catalogResult.products.filter((item) => item.status === 'published').length;
    catalogStats.draftProducts = catalogResult.products.filter((item) => item.status === 'draft').length;
    catalogStats.totalCategories = catalogResult.categories.length;
    catalogStats.publishedDocuments = documentResult.documents.filter((item) => item.status === 'published').length;
    catalogStats.newInquiries = inquiryResult.inquiries.filter((item) => item.status === 'new').length;
  } catch (error) {
    statsError.value = error instanceof Error && error.message
      ? error.message
      : '无法加载后台统计概览。';
  } finally {
    loadingStats.value = false;
  }
}

onMounted(loadOverviewStatistics);
</script>

<template>
  <div class="admin-overview">
    <section class="admin-overview__welcome">
      <div>
        <span class="product-admin-kicker">OVERVIEW</span>
        <h2>欢迎回来，{{ currentAdminAccount?.username || '管理员' }}</h2>
        <p>
          当前身份：<strong>{{ currentAdminAccount?.role === 'owner' ? '系统负责人' : '内容管理员' }}</strong>
          · 可在此快速管理官网产品矩阵、分类结构与账号权限。
        </p>
      </div>
      <NuxtLink class="product-admin-primary-button" :to="{ name: companyWebsiteAdminPages.products.name }">
        进入产品目录 <ArrowUpRight :size="16" aria-hidden="true" />
      </NuxtLink>
    </section>

    <p v-if="statsError" class="product-admin-error">{{ statsError }}</p>

    <section class="admin-overview__metrics" aria-label="内容概览统计">
      <article class="admin-stat-card">
        <span>全部产品</span>
        <strong>{{ loadingStats ? '—' : catalogStats.totalProducts }}</strong>
        <small>含草稿、已发布与归档产品</small>
      </article>
      <article class="admin-stat-card">
        <span>已发布上线</span>
        <strong class="is-green">{{ loadingStats ? '—' : catalogStats.publishedProducts }}</strong>
        <small>当前在官网公开展示</small>
      </article>
      <article class="admin-stat-card">
        <span>草稿待完善</span>
        <strong class="is-amber">{{ loadingStats ? '—' : catalogStats.draftProducts }}</strong>
        <small>尚未对外公开展示</small>
      </article>
      <article class="admin-stat-card">
        <span>产品分类</span>
        <strong>{{ loadingStats ? '—' : catalogStats.totalCategories }}</strong>
        <small>用于组织官网目录结构</small>
      </article>
      <article class="admin-stat-card">
        <span>PDF 资料</span>
        <strong class="is-green">{{ loadingStats ? '—' : catalogStats.publishedDocuments }}</strong>
        <small>已发布供官网访客下载</small>
      </article>
      <article class="admin-stat-card">
        <span>待跟进询盘</span>
        <strong class="is-amber">{{ loadingStats ? '—' : catalogStats.newInquiries }}</strong>
        <small>来自官网弹窗表单留言</small>
      </article>
    </section>

    <section
      v-for="group in companyWebsiteAdminNavigationGroups"
      :key="group.title"
      class="admin-overview__group"
    >
      <h2>{{ group.title }}</h2>
      <div class="admin-overview__links">
        <NuxtLink v-for="page in group.pages" :key="page.name" :to="{ name: page.name }">
          <span class="admin-overview__icon">
            <component :is="cardIcons[page.name] || Package" :size="19" aria-hidden="true" />
          </span>
          <div class="admin-overview__card-copy">
            <h3>{{ page.title }} <ArrowUpRight :size="17" aria-hidden="true" /></h3>
            <p>{{ page.description }}</p>
          </div>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.admin-overview {
  display: grid;
  gap: 24px;
}

.admin-overview__welcome {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 26px 28px;
  border: 1px solid var(--admin-line);
  border-radius: var(--admin-radius-md);
  background: var(--white);
  box-shadow: var(--admin-shadow-sm);
}

.admin-overview__welcome h2 {
  margin-top: 6px;
  color: var(--admin-ink);
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.admin-overview__welcome p {
  margin-top: 6px;
  color: var(--admin-muted);
  font-size: 13px;
}

.admin-overview__welcome p strong {
  color: var(--admin-ink);
}

.admin-overview__metrics {
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.admin-stat-card {
  display: grid;
  gap: 6px;
  padding: 20px 22px;
  border: 1px solid var(--admin-line);
  border-radius: var(--admin-radius-md);
  background: var(--white);
  box-shadow: var(--admin-shadow-sm);
}

.admin-stat-card span {
  color: var(--admin-muted);
  font-size: 12px;
  font-weight: 600;
}

.admin-stat-card strong {
  color: var(--admin-ink);
  font-family: var(--font-display);
  font-size: 30px;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.admin-stat-card strong.is-green {
  color: #1e6b43;
}

.admin-stat-card strong.is-amber {
  color: #9c6514;
}

.admin-stat-card small {
  color: var(--admin-muted);
  font-size: 11px;
}

.admin-overview__group h2 {
  margin: 0 0 12px;
  color: var(--admin-ink);
  font-size: 14px;
  font-weight: 700;
}

.admin-overview__links {
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
}

.admin-overview__links a {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 22px;
  border: 1px solid var(--admin-line);
  border-radius: var(--admin-radius-md);
  background: var(--white);
  box-shadow: var(--admin-shadow-sm);
  transition: border-color 160ms ease, transform 160ms ease, box-shadow 160ms ease;
}

.admin-overview__links a:hover,
.admin-overview__links a:focus-visible {
  border-color: var(--admin-accent);
  box-shadow: var(--admin-shadow-md);
  transform: translateY(-2px);
}

.admin-overview__icon {
  display: grid;
  width: 42px;
  height: 42px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 10px;
  background: rgba(182, 32, 44, 0.08);
  color: var(--admin-red);
}

.admin-overview__card-copy {
  flex: 1;
  min-width: 0;
}

.admin-overview__card-copy h3 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: var(--admin-ink);
  font-size: 16px;
  font-weight: 700;
  margin: 0 0 6px;
}

.admin-overview__card-copy p {
  margin: 0;
  color: var(--admin-muted);
  font-size: 13px;
  line-height: 1.6;
}

@media (max-width: 1180px) {
  .admin-overview__metrics {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .admin-overview__metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .admin-overview__metrics {
    grid-template-columns: 1fr;
  }
}
</style>
