<script setup lang="ts">
import { ArrowRight, ArrowUpRight } from '@lucide/vue';
import {
  getCompanyWebsiteCopy,
  type CompanyShowcaseLocale,
} from '~/data/company-showcase-copy';
import {
  getCompanyWebsitePublicPagePath,
} from '#shared/company-website-public-route-paths';

const props = defineProps<{
  locale: CompanyShowcaseLocale;
}>();

const content = computed(() => getCompanyWebsiteCopy(props.locale));
const getCompanyWebsiteAbsoluteUrl = useCompanyWebsiteAbsoluteUrl();

useSeoMeta({
  title: () => content.value.documentTitle,
  description: () => content.value.pageDescription,
  ogTitle: () => content.value.documentTitle,
  ogDescription: () => content.value.pageDescription,
  ogType: 'website',
  twitterCard: 'summary_large_image',
});

useHead(() => {
  const chineseHomeUrl = getCompanyWebsiteAbsoluteUrl(getCompanyWebsitePublicPagePath('zh-CN', 'home'));
  const englishHomeUrl = getCompanyWebsiteAbsoluteUrl(getCompanyWebsitePublicPagePath('en', 'home'));

  return {
    htmlAttrs: { lang: content.value.htmlLanguage },
    link: [
      { rel: 'canonical', href: props.locale === 'en' ? englishHomeUrl : chineseHomeUrl },
      { rel: 'alternate', hreflang: 'zh-CN', href: chineseHomeUrl },
      { rel: 'alternate', hreflang: 'en', href: englishHomeUrl },
      { rel: 'alternate', hreflang: 'x-default', href: chineseHomeUrl },
    ],
  };
});

</script>

<template>
  <div class="company-website" :lang="content.htmlLanguage">
    <CompanyWebsitePublicHeader :locale="props.locale" current-page="home" />

    <main>
      <section id="top" class="hero-section">
        <div class="hero-section__inner content-width">
          <div class="hero-copy">
            <p class="hero-copy__eyebrow">{{ content.hero.eyebrow }}</p>
            <h1>{{ content.hero.title }}</h1>
            <p class="hero-copy__offer">{{ content.hero.offer }}</p>
            <p class="hero-copy__description">{{ content.hero.description }}</p>
            <div class="hero-actions">
              <NuxtLink class="button button--accent" :to="getCompanyWebsitePublicPagePath(props.locale, 'products')">
                {{ content.hero.productsLabel }}
                <ArrowRight :size="17" :stroke-width="1.9" aria-hidden="true" />
              </NuxtLink>
              <NuxtLink class="button button--ghost-light" :to="getCompanyWebsitePublicPagePath(props.locale, 'manufacturing')">
                {{ content.hero.capabilitiesLabel }}
                <ArrowUpRight :size="16" :stroke-width="1.8" aria-hidden="true" />
              </NuxtLink>
            </div>
          </div>
          <p class="hero-index" aria-hidden="true">FUJIAN · CHINA <span>01 / 05</span></p>
        </div>
      </section>

      <CompanyWebsitePublicInformationSection :content="content" section="company" />

      <section class="products-section section-space" id="products">
        <div class="content-width">
          <div class="section-heading section-heading--wide">
            <div>
              <p class="section-eyebrow"><span>02</span>{{ content.productSection.eyebrow }}</p>
              <h2>{{ content.productSection.title }}</h2>
            </div>
            <p class="body-copy section-heading__description">{{ content.productSection.description }}</p>
          </div>

          <CompanyProductCatalogHighlights :locale="props.locale" />
        </div>
      </section>

      <CompanyWebsitePublicInformationSection :content="content" section="manufacturing" />
      <CompanyWebsitePublicInformationSection :content="content" section="customization" />
      <CompanyWebsitePublicInformationSection :content="content" section="contact" />
    </main>

    <CompanyWebsitePublicFooter :locale="props.locale" />
  </div>
</template>
