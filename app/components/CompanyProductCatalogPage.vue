<script setup lang="ts">
import { ArrowRight, ArrowUpRight, PackageOpen } from '@lucide/vue';
import { getCompanyWebsitePublicPagePath, getCompanyWebsitePublicProductPath } from '#shared/company-website-public-route-paths';
import type {
  CompanyProductCategory,
  CompanyProductLocale,
  CompanyProductSummary,
} from '~/types/company-product-catalog';

const props = defineProps<{
  locale: CompanyProductLocale;
  categorySlug?: string;
}>();

const locale = computed(() => props.locale);
const isEnglish = computed(() => locale.value === 'en');
const getCompanyWebsiteAbsoluteUrl = useCompanyWebsiteAbsoluteUrl();

const { data, error } = await useAsyncData(
  `company-product-directory-${props.locale}-${props.categorySlug || 'all'}`,
  async () => {
    const [catalog, productList] = await Promise.all([
      $fetch<{ categories: CompanyProductCategory[] }>('/api/public/product-catalog', {
        query: { locale: props.locale },
      }),
      $fetch<{ products: CompanyProductSummary[] }>('/api/public/products', {
        query: { locale: props.locale, category: props.categorySlug },
      }),
    ]);
    return { categories: catalog.categories, products: productList.products };
  },
);

const productCategories = computed(() => data.value?.categories || []);
const listedProducts = computed(() => data.value?.products || []);
const selectedCategory = computed(() =>
  productCategories.value.find((category) => category.slug === props.categorySlug),
);

if (props.categorySlug && !selectedCategory.value && !error.value) {
  throw createError({ statusCode: 404, statusMessage: 'Product category not found' });
}

const pageTitle = computed(() => {
  if (selectedCategory.value) return selectedCategory.value.name;
  return isEnglish.value ? 'Carbon fiber products' : '碳纤维产品目录';
});

const pageDescription = computed(() => selectedCategory.value?.description
  || (isEnglish.value
    ? 'Browse carbon fiber bicycle wheelsets and pickleball products manufactured for brand partners.'
    : '浏览为品牌客户开发制造的碳纤维自行车轮组和匹克球产品。'));

const productIndexPath = computed(() => getCompanyWebsitePublicProductPath(props.locale, props.categorySlug));
const alternateLanguagePath = computed(() => props.categorySlug
  ? getCompanyWebsitePublicProductPath(isEnglish.value ? 'zh-CN' : 'en', props.categorySlug)
  : undefined);
const { openInquiryModal } = useCompanyWebsiteSiteSettings();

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
    { rel: 'canonical', href: getCompanyWebsiteAbsoluteUrl(productIndexPath.value) },
    { rel: 'alternate', hreflang: 'zh-CN', href: getCompanyWebsiteAbsoluteUrl(getCompanyWebsitePublicProductPath('zh-CN', props.categorySlug)) },
    { rel: 'alternate', hreflang: 'en', href: getCompanyWebsiteAbsoluteUrl(getCompanyWebsitePublicProductPath('en', props.categorySlug)) },
    { rel: 'alternate', hreflang: 'x-default', href: getCompanyWebsiteAbsoluteUrl(getCompanyWebsitePublicProductPath('zh-CN', props.categorySlug)) },
  ],
}));

</script>

<template>
  <div class="company-website product-catalog-page" :lang="isEnglish ? 'en' : 'zh-CN'">
    <CompanyWebsitePublicHeader
      :locale="locale"
      current-page="products"
      :alternate-language-path="alternateLanguagePath"
    />

    <main>
      <section class="catalog-intro-section section-space">
        <div class="content-width">
          <p class="section-eyebrow"><span>01</span>{{ isEnglish ? 'PRODUCT DIRECTORY' : '产品目录' }}</p>
          <div class="catalog-intro-layout">
            <h1>{{ pageTitle }}</h1>
            <p class="body-copy">{{ pageDescription }}</p>
          </div>

          <nav class="product-category-filter" :aria-label="isEnglish ? 'Product categories' : '产品分类'">
            <NuxtLink
              :to="getCompanyWebsitePublicProductPath(locale)"
              :class="['product-category-filter__link', { 'is-current': !selectedCategory }]"
            >
              {{ isEnglish ? 'All products' : '全部产品' }}
              <span>{{ listedProducts.length }}</span>
            </NuxtLink>
            <NuxtLink
              v-for="category in productCategories"
              :key="category.id"
              :to="getCompanyWebsitePublicProductPath(locale, category.slug)"
              :class="['product-category-filter__link', { 'is-current': category.slug === selectedCategory?.slug }]"
            >
              {{ category.name }}
              <span>{{ category.productCount }}</span>
            </NuxtLink>
          </nav>
        </div>
      </section>

      <section class="product-directory-section section-space">
        <div class="content-width">
          <div v-if="listedProducts.length" class="product-grid">
            <article v-for="product in listedProducts" :key="product.id" class="product-item">
              <NuxtLink class="product-item__link" :to="getCompanyWebsitePublicProductPath(locale, product.categorySlug, product.slug)">
                <div :class="['product-item__visual', { 'product-item__visual--manufacturing': product.categorySlug === 'pickleball' }]">
                  <img
                    :src="product.primaryImage"
                    :alt="product.primaryImageAlt"
                    width="1000"
                    height="780"
                    loading="lazy"
                    decoding="async"
                  >
                  <span class="product-item__view">
                    {{ isEnglish ? 'View specifications' : '查看产品规格' }}
                    <ArrowUpRight :size="15" aria-hidden="true" />
                  </span>
                </div>
                <div class="product-item__copy">
                  <p class="product-item__category">{{ product.modelNumber || product.categoryName }}</p>
                  <h2>{{ product.name }}</h2>
                  <p class="product-item__description">{{ product.summary }}</p>
                  <p class="product-item__specification">
                    {{ product.specifications.slice(0, 2).map((item) => `${isEnglish ? item.labelEn : item.labelZh} ${item.value}${item.unit}`).join(' · ') }}
                  </p>
                </div>
              </NuxtLink>
            </article>
          </div>

          <div v-else class="product-empty-state">
            <PackageOpen :size="36" :stroke-width="1.4" aria-hidden="true" />
            <h2>{{ isEnglish ? 'Product information is being prepared' : '产品资料正在整理' }}</h2>
            <p>{{ isEnglish ? 'Contact our team to discuss product development and custom programs.' : '欢迎联系风展红团队，沟通产品开发与定制合作。' }}</p>
            <button
              type="button"
              class="button button--accent"
              @click="openInquiryModal(selectedCategory?.name)"
            >
              {{ isEnglish ? 'Contact the factory' : '联系工厂' }}
              <ArrowRight :size="16" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <section class="contact-section product-catalog-contact">
        <div class="content-width product-catalog-contact__inner">
          <div>
            <p class="section-eyebrow section-eyebrow--light">{{ isEnglish ? 'OEM / ODM' : 'OEM / ODM 定制合作' }}</p>
            <h2>{{ isEnglish ? 'Build your next carbon product program' : '为您的品牌开发下一款碳纤维产品' }}</h2>
          </div>
          <button
            type="button"
            class="button button--accent"
            @click="openInquiryModal(selectedCategory?.name)"
          >
            {{ isEnglish ? 'Discuss a project' : '沟通合作项目' }}
            <ArrowRight :size="16" aria-hidden="true" />
          </button>
        </div>
      </section>
    </main>

    <CompanyWebsitePublicFooter :locale="locale" />
  </div>
</template>
