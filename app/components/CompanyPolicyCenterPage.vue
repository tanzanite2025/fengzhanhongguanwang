<script setup lang="ts">
import { ArrowRight, Calendar, FileCheck2, ScrollText } from '@lucide/vue';
import {
  getCompanyWebsitePublicPagePath,
  getCompanyWebsitePublicPolicyPath,
} from '#shared/company-website-public-route-paths';
import type {
  CompanyProductLocale,
  CompanyWebsitePublicPolicyPayload,
} from '~/types/company-product-catalog';

const props = defineProps<{
  locale: CompanyProductLocale;
  policySlug?: string;
}>();

const isEnglish = computed(() => props.locale === 'en');
const getCompanyWebsiteAbsoluteUrl = useCompanyWebsiteAbsoluteUrl();
const { openInquiryModal } = useCompanyWebsiteSiteSettings();

const { data } = await useAsyncData(
  `company-public-policies-page-${props.locale}`,
  () => $fetch<CompanyWebsitePublicPolicyPayload>('/api/public/policies', {
    query: { locale: props.locale },
  }),
);

const allPolicies = computed(() => data.value?.policies || []);

const activePolicy = computed(() => {
  if (!allPolicies.value.length) return undefined;
  if (!props.policySlug) return allPolicies.value[0];
  return allPolicies.value.find((item) => item.slug === props.policySlug);
});

if (props.policySlug && !activePolicy.value) {
  throw createError({
    statusCode: 404,
    statusMessage: isEnglish.value ? 'Policy document not found' : '未找到对应的政策文档',
  });
}

type PolicyContentBlock =
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] };

function parsePolicyBlocks(rawContent: string): PolicyContentBlock[] {
  const blocks: PolicyContentBlock[] = [];
  const normalized = rawContent.replace(/\r\n/g, '\n').trim();
  if (!normalized) return blocks;

  const chunks = normalized.split(/\n{2,}/);
  for (const chunk of chunks) {
    const lines = chunk
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (!lines.length) continue;

    let paragraphLines: string[] = [];
    let listItems: string[] = [];

    const flushParagraph = (): void => {
      if (paragraphLines.length) {
        blocks.push({ type: 'paragraph', text: paragraphLines.join('\n') });
        paragraphLines = [];
      }
    };

    const flushList = (): void => {
      if (listItems.length) {
        blocks.push({ type: 'list', items: listItems });
        listItems = [];
      }
    };

    for (const line of lines) {
      if (line.startsWith('## ')) {
        flushParagraph();
        flushList();
        blocks.push({ type: 'heading', text: line.slice(3).trim() });
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        flushParagraph();
        listItems.push(line.slice(2).trim());
      } else {
        flushList();
        paragraphLines.push(line);
      }
    }

    flushParagraph();
    flushList();
  }

  return blocks;
}

const activeBlocks = computed(() => parsePolicyBlocks(activePolicy.value?.content || ''));

const currentPolicyPath = computed(() =>
  getCompanyWebsitePublicPolicyPath(props.locale, activePolicy.value?.slug || props.policySlug),
);
const alternateLanguagePath = computed(() =>
  getCompanyWebsitePublicPolicyPath(
    isEnglish.value ? 'zh-CN' : 'en',
    activePolicy.value?.slug || props.policySlug,
  ),
);
const contactPath = computed(() => getCompanyWebsitePublicPagePath(props.locale, 'contact'));

const pageTitle = computed(() => {
  if (activePolicy.value) return activePolicy.value.title;
  return isEnglish.value ? 'Policies & Compliance' : '政策与合规中心';
});

const pageDescription = computed(() => {
  if (activePolicy.value?.summary) return activePolicy.value.summary;
  return isEnglish.value
    ? 'Official Cookie Policy, Privacy Policy, and Terms of Use for Fujian Fengzhanhong Composite Materials Technology Co., Ltd.'
    : '查看福建风展红复材科技有限公司官网的 Cookie 政策、隐私政策及网站使用条款与技术声明。';
});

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
    { rel: 'canonical', href: getCompanyWebsiteAbsoluteUrl(currentPolicyPath.value) },
    {
      rel: 'alternate',
      hreflang: 'zh-CN',
      href: getCompanyWebsiteAbsoluteUrl(getCompanyWebsitePublicPolicyPath('zh-CN', activePolicy.value?.slug)),
    },
    {
      rel: 'alternate',
      hreflang: 'en',
      href: getCompanyWebsiteAbsoluteUrl(getCompanyWebsitePublicPolicyPath('en', activePolicy.value?.slug)),
    },
    {
      rel: 'alternate',
      hreflang: 'x-default',
      href: getCompanyWebsiteAbsoluteUrl(getCompanyWebsitePublicPolicyPath('zh-CN', activePolicy.value?.slug)),
    },
  ],
}));
</script>

<template>
  <div class="company-website company-information-page" :lang="isEnglish ? 'en' : 'zh-CN'">
    <CompanyWebsitePublicHeader
      :locale="props.locale"
      current-page="policy"
      :alternate-language-path="alternateLanguagePath"
    />

    <main>
      <section class="catalog-intro-section section-space">
        <div class="content-width">
          <p class="section-eyebrow"><span>POLICY</span>{{ isEnglish ? 'LEGAL & COMPLIANCE CENTER' : '政策与合规中心' }}</p>
          <div class="catalog-intro-layout">
            <h1>{{ isEnglish ? 'Website Policies & Compliance' : '官网政策与合规声明' }}</h1>
            <p class="body-lead">
              {{
                isEnglish
                  ? 'Review how we handle strictly necessary cookies, inquiry privacy protection, and engineering reference terms.'
                  : '查阅福建风展红复材科技有限公司在 Cookie 使用、询盘信息保护及官网技术规格声明方面的正式条款。'
              }}
            </p>
          </div>

          <nav
            v-if="allPolicies.length"
            class="product-category-filter"
            :aria-label="isEnglish ? 'Policy documents' : '政策分类导航'"
          >
            <NuxtLink
              v-for="item in allPolicies"
              :key="item.id"
              :to="getCompanyWebsitePublicPolicyPath(props.locale, item.slug)"
              class="product-category-filter__link"
              :class="{ 'is-active': activePolicy?.slug === item.slug }"
            >
              <ScrollText :size="15" aria-hidden="true" />
              <span>{{ item.title }}</span>
            </NuxtLink>
          </nav>
        </div>
      </section>

      <section class="policy-center-section section-space">
        <div class="content-width">
          <div v-if="activePolicy" class="policy-center-layout">
            <aside class="policy-center-sidebar" :aria-label="isEnglish ? 'Policy list' : '政策文档列表'">
              <p class="policy-center-sidebar__label">
                {{ isEnglish ? 'DOCUMENT INDEX' : '政策目录' }}
              </p>
              <NuxtLink
                v-for="item in allPolicies"
                :key="item.id"
                :to="getCompanyWebsitePublicPolicyPath(props.locale, item.slug)"
                class="policy-center-sidebar__item"
                :class="{ 'is-active': activePolicy.slug === item.slug }"
              >
                <strong>{{ item.title }}</strong>
                <small>{{ item.version }} · {{ item.effectiveDate }}</small>
              </NuxtLink>
            </aside>

            <article class="policy-article-card">
              <header class="policy-article-card__header">
                <div class="policy-article-card__badges">
                  <span class="policy-meta-pill">
                    <FileCheck2 :size="13" aria-hidden="true" />
                    {{ activePolicy.version }}
                  </span>
                  <span class="policy-meta-pill">
                    <Calendar :size="13" aria-hidden="true" />
                    {{ isEnglish ? `Effective ${activePolicy.effectiveDate}` : `生效日期 ${activePolicy.effectiveDate}` }}
                  </span>
                </div>
                <h2>{{ activePolicy.title }}</h2>
                <p v-if="activePolicy.summary" class="policy-article-card__summary">
                  {{ activePolicy.summary }}
                </p>
              </header>

              <div class="policy-article-content">
                <template v-for="(block, index) in activeBlocks" :key="index">
                  <h3 v-if="block.type === 'heading'">{{ block.text }}</h3>
                  <ul v-else-if="block.type === 'list'">
                    <li v-for="(li, liIndex) in block.items" :key="liIndex">{{ li }}</li>
                  </ul>
                  <p v-else>{{ block.text }}</p>
                </template>
              </div>
            </article>
          </div>

          <div v-else class="catalog-empty-state">
            <ScrollText :size="28" aria-hidden="true" />
            <h2>{{ isEnglish ? 'No published policies available' : '暂无已发布的政策文档' }}</h2>
            <p>
              {{
                isEnglish
                  ? 'Please publish policy documents from the admin console to make them visible here.'
                  : '请先在管理后台“政策法规”中发布相关条款。'
              }}
            </p>
          </div>
        </div>
      </section>

      <section class="product-catalog-contact section-space">
        <div class="content-width product-catalog-contact__inner">
          <div>
            <p class="section-eyebrow"><span>COMPLIANCE SUPPORT</span>{{ isEnglish ? 'HAVE QUESTIONS?' : '合规与资料咨询' }}</p>
            <h2>
              {{
                isEnglish
                  ? 'Questions about our privacy or cookie policy?'
                  : '需要进一步确认隐私、Cookie 或技术条款细节？'
              }}
            </h2>
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 12px;">
            <button type="button" class="primary-button" @click="openInquiryModal(activePolicy?.title)">
              {{ isEnglish ? 'Contact Us' : '在线联系工厂' }}
              <ArrowRight :size="16" aria-hidden="true" />
            </button>
            <NuxtLink class="secondary-button" :to="contactPath">
              {{ isEnglish ? 'Factory Information' : '查看工厂联系方式' }}
            </NuxtLink>
          </div>
        </div>
      </section>
    </main>

    <CompanyWebsitePublicFooter :locale="props.locale" />
  </div>
</template>
