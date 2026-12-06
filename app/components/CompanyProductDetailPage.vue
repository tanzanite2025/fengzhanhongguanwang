<script setup lang="ts">
import { ArrowLeft, ArrowRight, ArrowUpRight } from '@lucide/vue';
import type { CompanyProductDetail, CompanyProductLocale } from '~/types/company-product-catalog';

const props = defineProps<{
  locale: CompanyProductLocale;
  categorySlug: string;
  productSlug: string;
}>();

const isEnglish = computed(() => props.locale === 'en');
const websitePathPrefix = computed(() => isEnglish.value ? '/en' : '');
const getCompanyWebsiteAbsoluteUrl = useCompanyWebsiteAbsoluteUrl();
const productDetailPath = computed(() => `${websitePathPrefix.value}/products/${props.categorySlug}/${props.productSlug}/`);
const categoryPath = computed(() => `${websitePathPrefix.value}/products/${props.categorySlug}/`);

const { data: product } = await useAsyncData(
  `company-product-detail-${props.locale}-${props.categorySlug}-${props.productSlug}`,
  () => $fetch<CompanyProductDetail>(`/api/public/products/${props.categorySlug}/${props.productSlug}`, {
    query: { locale: props.locale },
  }).catch((error: unknown) => {
    const statusCode = error && typeof error === 'object' && 'statusCode' in error
      ? Number(error.statusCode)
      : 500;
    throw createError({ statusCode, statusMessage: statusCode === 404 ? 'Product not found' : 'Product information is unavailable' });
  }),
);

if (!product.value) {
  throw createError({ statusCode: 404, statusMessage: 'Product not found' });
}

const pageTitle = computed(() => product.value?.metaTitle || product.value?.name || 'Fengzhanhong product');
const pageDescription = computed(() => product.value?.metaDescription || product.value?.summary || '');
const contactPath = computed(() => isEnglish.value ? '/en/#contact' : '/#contact');

useSeoMeta({
  title: () => `${pageTitle.value} | ${isEnglish.value ? 'Fengzhanhong Composites' : '风展红复材'}`,
  description: pageDescription,
  ogTitle: pageTitle,
  ogDescription: pageDescription,
  ogImage: () => getCompanyWebsiteAbsoluteUrl(product.value?.primaryImage || '/'),
  ogType: 'website',
});

useHead(() => ({
  htmlAttrs: { lang: isEnglish.value ? 'en' : 'zh-CN' },
  link: [
    { rel: 'canonical', href: getCompanyWebsiteAbsoluteUrl(productDetailPath.value) },
    { rel: 'alternate', hreflang: 'zh-CN', href: getCompanyWebsiteAbsoluteUrl('/products/' + props.categorySlug + '/' + props.productSlug + '/') },
    { rel: 'alternate', hreflang: 'en', href: getCompanyWebsiteAbsoluteUrl('/en/products/' + props.categorySlug + '/' + props.productSlug + '/') },
    { rel: 'alternate', hreflang: 'x-default', href: getCompanyWebsiteAbsoluteUrl('/products/' + props.categorySlug + '/' + props.productSlug + '/') },
  ],
  script: product.value ? [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.value.name,
      description: product.value.summary,
      image: product.value.images.map((image) => image.url),
      sku: product.value.modelNumber || undefined,
      brand: { '@type': 'Brand', name: 'Fengzhanhong' },
    }).replace(/</g, '\\u003C'),
  }] : [],
}));
</script>

<template>
  <div v-if="product" class="company-website product-detail-page" :lang="isEnglish ? 'en' : 'zh-CN'">
    <CompanyWebsiteSubpageHeader
      :locale="locale"
      current-page="product-detail"
      :product-index-path="productDetailPath"
    />

    <main>
      <section class="product-detail-section section-space">
        <div class="content-width">
          <NuxtLink class="product-detail-back" :to="categoryPath">
            <ArrowLeft :size="15" aria-hidden="true" />
            {{ product.categoryName }}
          </NuxtLink>

          <div class="product-detail-layout">
            <figure class="product-detail-gallery">
              <img
                class="product-detail-gallery__main"
                :src="product.primaryImage"
                :alt="product.primaryImageAlt"
                width="1200"
                height="1000"
                fetchpriority="high"
              >
              <figcaption v-if="product.images.length > 1" class="product-detail-gallery__thumbs">
                <img
                  v-for="image in product.images.slice(1)"
                  :key="image.url"
                  :src="image.url"
                  :alt="isEnglish ? image.altEn : image.altZh"
                  width="160"
                  height="140"
                  loading="lazy"
                >
              </figcaption>
            </figure>

            <div class="product-detail-copy">
              <p class="product-item__category">{{ product.modelNumber || product.categoryName }}</p>
              <h1>{{ product.name }}</h1>
              <p class="product-detail-summary">{{ product.summary }}</p>
              <p v-if="product.modelNumber" class="product-detail-model">
                {{ isEnglish ? 'Model' : '型号' }} <strong>{{ product.modelNumber }}</strong>
              </p>

              <div class="product-detail-actions">
                <a class="button button--accent" :href="contactPath">
                  {{ isEnglish ? 'Discuss this product' : '咨询这款产品' }}
                  <ArrowRight :size="17" aria-hidden="true" />
                </a>
                <a class="product-detail-download" :href="contactPath">
                  {{ isEnglish ? 'Request specifications' : '索取产品资料' }}
                  <ArrowUpRight :size="15" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          <div class="product-detail-information">
            <section class="product-description-panel">
              <p class="section-eyebrow"><span>01</span>{{ isEnglish ? 'PRODUCT OVERVIEW' : '产品介绍' }}</p>
              <h2>{{ isEnglish ? 'Designed for your program' : '为项目需求而开发' }}</h2>
              <p class="product-detail-body">{{ product.description }}</p>
              <div v-if="product.usage" class="product-detail-subsection">
                <h3>{{ isEnglish ? 'Applications' : '适用场景' }}</h3>
                <p class="product-detail-body">{{ product.usage }}</p>
              </div>
              <div v-if="product.customization" class="product-detail-subsection">
                <h3>{{ isEnglish ? 'Customization' : '定制支持' }}</h3>
                <p class="product-detail-body">{{ product.customization }}</p>
              </div>
            </section>

            <section class="product-specification-panel">
              <p class="section-eyebrow"><span>02</span>{{ isEnglish ? 'SPECIFICATIONS' : '规格参数' }}</p>
              <dl class="product-specification-table">
                <div v-for="specification in product.specifications" :key="`${specification.labelZh}-${specification.labelEn}`">
                  <dt>{{ isEnglish ? (specification.labelEn || specification.labelZh) : specification.labelZh }}</dt>
                  <dd>{{ specification.value }}<span v-if="specification.unit"> {{ specification.unit }}</span></dd>
                </div>
              </dl>
              <p v-if="product.specificationNote" class="product-specification-note">{{ product.specificationNote }}</p>
            </section>
          </div>
        </div>
      </section>

      <section class="contact-section product-detail-contact">
        <div class="content-width product-catalog-contact__inner">
          <div>
            <p class="section-eyebrow section-eyebrow--light">{{ isEnglish ? 'OEM / ODM' : 'OEM / ODM 定制合作' }}</p>
            <h2>{{ isEnglish ? 'Discuss this specification with our team' : '和风展红团队沟通具体配置' }}</h2>
          </div>
          <a class="button button--accent" :href="contactPath">
            {{ isEnglish ? 'Contact the factory' : '联系工厂' }}
            <ArrowRight :size="16" aria-hidden="true" />
          </a>
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <div class="content-width site-footer__inner">
        <div>
          <p class="site-footer__brand">{{ isEnglish ? 'Fujian Fengzhanhong Composite Materials Technology Co., Ltd.' : '福建风展红复材科技有限公司' }}</p>
          <p>{{ isEnglish ? 'Carbon fiber bicycle rims and pickleball paddle manufacturing' : '碳纤维自行车轮圈与匹克球拍研发制造' }}</p>
        </div>
        <NuxtLink class="product-detail-footer-link" :to="categoryPath">{{ product.categoryName }}</NuxtLink>
      </div>
    </footer>
  </div>
</template>
