<script setup lang="ts">
import { ArrowRight, ArrowUpRight } from '@lucide/vue';
import { getCompanyWebsitePublicProductPath } from '#shared/company-website-public-route-paths';
import type { CompanyProductCatalogPayload, CompanyProductLocale } from '~/types/company-product-catalog';

const props = defineProps<{
  locale: CompanyProductLocale;
}>();

const { data } = await useAsyncData(
  `company-product-highlights-${props.locale}`,
  () => $fetch<CompanyProductCatalogPayload>('/api/public/product-catalog', {
    query: { locale: props.locale },
  }),
);

</script>

<template>
  <div class="product-highlights">
    <nav class="product-category-cards" :aria-label="locale === 'en' ? 'Product categories' : '产品分类'">
      <NuxtLink
        v-for="category in data?.categories || []"
        :key="category.id"
        class="product-category-card"
        :to="getCompanyWebsitePublicProductPath(locale, category.slug)"
      >
        <span>{{ category.name }}</span>
        <span class="product-category-card__count">{{ category.productCount }} {{ locale === 'en' ? 'products' : '款产品' }}</span>
      </NuxtLink>
    </nav>

    <div v-if="data?.featuredProducts.length" class="product-grid">
      <article v-for="product in data.featuredProducts.slice(0, 4)" :key="product.id" class="product-item">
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
              {{ locale === 'en' ? 'View specifications' : '查看产品规格' }}
              <ArrowUpRight :size="14" aria-hidden="true" />
            </span>
          </div>
          <div class="product-item__copy">
            <p class="product-item__category">{{ product.modelNumber || product.categoryName }}</p>
            <h3>{{ product.name }}</h3>
            <p class="product-item__description">{{ product.summary }}</p>
            <p class="product-item__specification">
              {{ product.specifications.slice(0, 2).map((item) => `${locale === 'en' ? (item.labelEn || item.labelZh) : item.labelZh} ${item.value}${item.unit}`).join(' · ') }}
            </p>
          </div>
        </NuxtLink>
      </article>
    </div>

    <NuxtLink class="product-all-link" :to="getCompanyWebsitePublicProductPath(locale)">
      {{ locale === 'en' ? 'Browse all products' : '浏览全部产品' }}
      <ArrowRight :size="16" aria-hidden="true" />
    </NuxtLink>
  </div>
</template>
