<script setup lang="ts">
import { ArrowRight, Download, ExternalLink, FileText, FolderOpen } from '@lucide/vue';
import { getCompanyWebsitePublicPagePath } from '#shared/company-website-public-route-paths';
import type {
  CompanyProductLocale,
  CompanyWebsitePublicDocumentPayload,
} from '~/types/company-product-catalog';

const props = defineProps<{
  locale: CompanyProductLocale;
}>();

const isEnglish = computed(() => props.locale === 'en');
const getCompanyWebsiteAbsoluteUrl = useCompanyWebsiteAbsoluteUrl();
const { openInquiryModal } = useCompanyWebsiteSiteSettings();

const { data } = await useAsyncData(
  `company-public-documents-${props.locale}`,
  () => $fetch<CompanyWebsitePublicDocumentPayload>('/api/public/documents', {
    query: { locale: props.locale },
  }),
);

const allDocuments = computed(() => data.value?.documents || []);
const selectedLabel = ref('all');
const cooldownDocumentIds = ref<Record<string, boolean>>({});
const actionNoticeMessage = ref('');
const cooldownTimers = new Map<string, ReturnType<typeof setTimeout>>();

function buildDocumentDownloadUrl(doc: CompanyWebsitePublicDocumentPayload['documents'][number]): string {
  return `${doc.fileUrl}?download=1&name=${encodeURIComponent(doc.fileName || doc.title)}`;
}

function handleDocumentActionClick(
  event: MouseEvent,
  docId: string,
  actionType: 'download' | 'preview',
): void {
  if (cooldownDocumentIds.value[docId]) {
    event.preventDefault();
    actionNoticeMessage.value = isEnglish.value
      ? 'Your file request was just submitted. Please wait a moment before clicking again.'
      : '已触发下载或预览请求，请稍候片刻再重复点击，避免触发频率限制。';
    return;
  }

  cooldownDocumentIds.value = { ...cooldownDocumentIds.value, [docId]: true };
  actionNoticeMessage.value = actionType === 'download'
    ? (isEnglish.value ? 'Download started.' : '已开始下载 PDF 图册。')
    : (isEnglish.value ? 'Opening PDF preview in a new tab.' : '正在新标签页打开 PDF 在线预览。');

  const existingTimer = cooldownTimers.get(docId);
  if (existingTimer) clearTimeout(existingTimer);

  const timer = setTimeout(() => {
    const nextState = { ...cooldownDocumentIds.value };
    delete nextState[docId];
    cooldownDocumentIds.value = nextState;
    cooldownTimers.delete(docId);
  }, 2500);
  cooldownTimers.set(docId, timer);
}

onBeforeUnmount(() => {
  for (const timer of cooldownTimers.values()) {
    clearTimeout(timer);
  }
  cooldownTimers.clear();
});

const availableLabels = computed(() => {
  const labels = new Set<string>();
  for (const doc of allDocuments.value) {
    if (doc.categoryLabel) labels.add(doc.categoryLabel);
  }
  return Array.from(labels);
});

const visibleDocuments = computed(() => {
  if (selectedLabel.value === 'all') return allDocuments.value;
  return allDocuments.value.filter((doc) => doc.categoryLabel === selectedLabel.value);
});

function formatDocumentFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return 'PDF';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function formatDocumentDate(iso: string): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

const pagePath = computed(() => getCompanyWebsitePublicPagePath(props.locale, 'downloads'));
const contactPath = computed(() => getCompanyWebsitePublicPagePath(props.locale, 'contact'));
const pageTitle = computed(() => (isEnglish.value ? 'Product Catalogs & Downloads' : '产品图册与资料下载'));
const pageDescription = computed(() =>
  isEnglish.value
    ? 'Download official Fengzhanhong carbon fiber rim and pickleball product catalogs in PDF format.'
    : '下载风展红碳纤维车圈、轮组与匹克球拍官方 PDF 产品图册与规格资料。',
);

useSeoMeta({
  title: () => `${pageTitle.value} | ${isEnglish.value ? 'Fengzhanhong Composites' : '风展红复材'}`,
  description: pageDescription,
  ogTitle: pageTitle,
  ogDescription: pageDescription,
  ogType: 'website',
});

useHead(() => ({
  htmlAttrs: { lang: isEnglish.value ? 'en' : 'zh-CN' },
  link: [
    { rel: 'canonical', href: getCompanyWebsiteAbsoluteUrl(pagePath.value) },
    { rel: 'alternate', hreflang: 'zh-CN', href: getCompanyWebsiteAbsoluteUrl(getCompanyWebsitePublicPagePath('zh-CN', 'downloads')) },
    { rel: 'alternate', hreflang: 'en', href: getCompanyWebsiteAbsoluteUrl(getCompanyWebsitePublicPagePath('en', 'downloads')) },
    { rel: 'alternate', hreflang: 'x-default', href: getCompanyWebsiteAbsoluteUrl(getCompanyWebsitePublicPagePath('zh-CN', 'downloads')) },
  ],
}));
</script>

<template>
  <div class="company-website company-information-page" :lang="isEnglish ? 'en' : 'zh-CN'">
    <CompanyWebsitePublicHeader :locale="props.locale" current-page="downloads" />

    <main>
      <section class="catalog-intro-section section-space">
        <div class="content-width">
          <p class="section-eyebrow"><span>01</span>{{ isEnglish ? 'RESOURCE CENTER' : '资料中心' }}</p>
          <div class="catalog-intro-layout">
            <h1>{{ pageTitle }}</h1>
            <p class="body-copy">{{ pageDescription }}</p>
          </div>

          <nav v-if="availableLabels.length" class="product-category-filter" :aria-label="isEnglish ? 'Document categories' : '资料筛选'">
            <button
              type="button"
              :class="['product-category-filter__link', { 'is-current': selectedLabel === 'all' }]"
              @click="selectedLabel = 'all'"
            >
              {{ isEnglish ? 'All catalogs' : '全部资料' }}
              <span>{{ allDocuments.length }}</span>
            </button>
            <button
              v-for="label in availableLabels"
              :key="label"
              type="button"
              :class="['product-category-filter__link', { 'is-current': selectedLabel === label }]"
              @click="selectedLabel = label"
            >
              {{ label }}
            </button>
          </nav>
        </div>
      </section>

      <section class="product-directory-section section-space">
        <div class="content-width">
          <p v-if="actionNoticeMessage" class="document-download-notice" role="status">
            {{ actionNoticeMessage }}
          </p>
          <div v-if="visibleDocuments.length" class="document-download-grid">
            <article v-for="doc in visibleDocuments" :key="doc.id" class="document-card">
              <div class="document-card__header">
                <span class="document-card__icon" aria-hidden="true">
                  <FileText :size="22" :stroke-width="1.75" />
                </span>
                <div class="document-card__badges">
                  <span v-if="doc.categoryLabel" class="document-card__badge">{{ doc.categoryLabel }}</span>
                  <span v-if="doc.version" class="document-card__version">{{ doc.version }}</span>
                </div>
              </div>

              <div class="document-card__body">
                <h2>{{ doc.title }}</h2>
                <p v-if="doc.description">{{ doc.description }}</p>
              </div>

              <div class="document-card__meta">
                <span>PDF · {{ formatDocumentFileSize(doc.fileSize) }}</span>
                <span v-if="doc.updatedAt">{{ isEnglish ? 'Updated' : '更新于' }} {{ formatDocumentDate(doc.updatedAt) }}</span>
              </div>

              <div class="document-card__actions">
                <a
                  class="button button--accent document-card__download-btn"
                  :class="{ 'is-cooling': cooldownDocumentIds[doc.id] }"
                  :href="buildDocumentDownloadUrl(doc)"
                  :download="doc.fileName || `${doc.slug}.pdf`"
                  @click="handleDocumentActionClick($event, doc.id, 'download')"
                >
                  <Download :size="16" aria-hidden="true" />
                  {{
                    cooldownDocumentIds[doc.id]
                      ? (isEnglish ? 'Downloading…' : '正在准备下载…')
                      : (isEnglish ? 'Download PDF' : '下载 PDF 图册')
                  }}
                </a>
                <a
                  class="document-card__preview-btn"
                  :class="{ 'is-cooling': cooldownDocumentIds[doc.id] }"
                  :href="doc.fileUrl"
                  target="_blank"
                  rel="noreferrer"
                  @click="handleDocumentActionClick($event, doc.id, 'preview')"
                >
                  <ExternalLink :size="15" aria-hidden="true" />
                  {{ isEnglish ? 'Preview' : '在线预览' }}
                </a>
              </div>
            </article>
          </div>

          <div v-else class="product-empty-state">
            <FolderOpen :size="36" :stroke-width="1.4" aria-hidden="true" />
            <h2>{{ isEnglish ? 'Product catalogs are being prepared' : '产品 PDF 图册正在整理上传' }}</h2>
            <p>{{ isEnglish ? 'Contact our team directly for the latest specifications and OEM/ODM brochures.' : '欢迎联系风展红团队直接获取最新电子图册与详细产品规格书。' }}</p>
            <button
              type="button"
              class="button button--accent"
              @click="openInquiryModal(isEnglish ? 'Product Catalogs (PDF)' : '产品 PDF 图册与规格书')"
            >
              {{ isEnglish ? 'Contact the factory' : '联系工厂获取资料' }}
              <ArrowRight :size="16" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </main>

    <CompanyWebsitePublicFooter :locale="props.locale" />
  </div>
</template>
