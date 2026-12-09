<script setup lang="ts">
import { ArrowLeft, ArrowRight, ArrowUpRight } from '@lucide/vue';
import { getCompanyWebsitePublicPagePath, getCompanyWebsitePublicProductPath } from '#shared/company-website-public-route-paths';
import type { CompanyProductDetail, CompanyProductLocale } from '~/types/company-product-catalog';

const props = defineProps<{
  locale: CompanyProductLocale;
  categorySlug: string;
  productSlug: string;
}>();

const isEnglish = computed(() => props.locale === 'en');
const getCompanyWebsiteAbsoluteUrl = useCompanyWebsiteAbsoluteUrl();
const productDetailPath = computed(() => getCompanyWebsitePublicProductPath(props.locale, props.categorySlug, props.productSlug));
const categoryPath = computed(() => getCompanyWebsitePublicProductPath(props.locale, props.categorySlug));
const alternateLanguagePath = computed(() => getCompanyWebsitePublicProductPath(
  isEnglish.value ? 'zh-CN' : 'en', props.categorySlug, props.productSlug,
));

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
const downloadsPath = computed(() => getCompanyWebsitePublicPagePath(props.locale, 'downloads'));
const { openInquiryModal } = useCompanyWebsiteSiteSettings();
const inquiryProductLabel = computed(() => {
  if (!product.value) return '';
  return product.value.modelNumber
    ? `${product.value.modelNumber} · ${product.value.name}`
    : product.value.name;
});
const selectedImageIndex = ref(0);
const activeGalleryImage = computed(() => {
  const images = product.value?.images || [];
  const chosen = images[selectedImageIndex.value];
  if (chosen) {
    return {
      url: chosen.url,
      alt: (isEnglish.value ? chosen.altEn : chosen.altZh) || product.value?.primaryImageAlt || '',
    };
  }
  return {
    url: product.value?.primaryImage || '',
    alt: product.value?.primaryImageAlt || '',
  };
});

watch(
  () => [props.categorySlug, props.productSlug],
  () => {
    selectedImageIndex.value = 0;
  },
);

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
    { rel: 'alternate', hreflang: 'zh-CN', href: getCompanyWebsiteAbsoluteUrl(getCompanyWebsitePublicProductPath('zh-CN', props.categorySlug, props.productSlug)) },
    { rel: 'alternate', hreflang: 'en', href: getCompanyWebsiteAbsoluteUrl(getCompanyWebsitePublicProductPath('en', props.categorySlug, props.productSlug)) },
    { rel: 'alternate', hreflang: 'x-default', href: getCompanyWebsiteAbsoluteUrl(getCompanyWebsitePublicProductPath('zh-CN', props.categorySlug, props.productSlug)) },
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
    <CompanyWebsitePublicHeader
      :locale="locale"
      current-page="products"
      :alternate-language-path="alternateLanguagePath"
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
              <div class="product-detail-gallery__stage">
                <img
                  class="product-detail-gallery__main"
                  :src="activeGalleryImage.url"
                  :alt="activeGalleryImage.alt"
                  width="1200"
                  height="1000"
                  fetchpriority="high"
                >
              </div>
              <figcaption v-if="product.images.length > 1" class="product-detail-gallery__thumbs">
                <button
                  v-for="(image, index) in product.images"
                  :key="image.url"
                  type="button"
                  :class="['product-detail-gallery__thumb', { 'is-active': index === selectedImageIndex }]"
                  :aria-label="(isEnglish ? image.altEn : image.altZh) || `${product.name} ${index + 1}`"
                  @click="selectedImageIndex = index"
                >
                  <img
                    :src="image.url"
                    :alt="(isEnglish ? image.altEn : image.altZh) || product.name"
                    width="160"
                    height="140"
                    loading="lazy"
                  >
                </button>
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
                <button
                  type="button"
                  class="button button--accent"
                  @click="openInquiryModal(inquiryProductLabel)"
                >
                  {{ isEnglish ? 'Discuss this product' : '咨询这款产品' }}
                  <ArrowRight :size="17" aria-hidden="true" />
                </button>
                <NuxtLink class="product-detail-download" :to="downloadsPath">
                  {{ isEnglish ? 'Download catalogs (PDF)' : '下载产品图册（PDF）' }}
                  <ArrowUpRight :size="15" aria-hidden="true" />
                </NuxtLink>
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
          <button
            type="button"
            class="button button--accent"
            @click="openInquiryModal(inquiryProductLabel)"
          >
            {{ isEnglish ? 'Contact the factory' : '联系工厂' }}
            <ArrowRight :size="16" aria-hidden="true" />
          </button>
        </div>
      </section>
    </main>

    <CompanyWebsitePublicFooter :locale="locale" />
  </div>
</template>
