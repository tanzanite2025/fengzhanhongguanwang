<script setup lang="ts">
import { getCompanyWebsiteCopy } from '~/data/company-showcase-copy';
import {
  getCompanyWebsitePublicPagePath,
  type CompanyWebsitePublicInformationPage,
  type CompanyWebsitePublicLocale,
} from '#shared/company-website-public-route-paths';

const props = defineProps<{
  locale: CompanyWebsitePublicLocale;
  section: CompanyWebsitePublicInformationPage;
}>();

const content = computed(() => getCompanyWebsiteCopy(props.locale));
const pageContent = computed(() => content.value[props.section]);
const pageDescription = computed(() => props.section === 'company'
  ? content.value.company.paragraphs[0]
  : content.value[props.section].description);
const getAbsoluteUrl = useCompanyWebsiteAbsoluteUrl();

useSeoMeta({
  title: () => `${pageContent.value.title} | ${props.locale === 'en' ? 'Fengzhanhong Composites' : '风展红复材'}`,
  description: pageDescription,
  ogType: 'website',
});

useHead(() => {
  const chineseUrl = getAbsoluteUrl(getCompanyWebsitePublicPagePath('zh-CN', props.section));
  const englishUrl = getAbsoluteUrl(getCompanyWebsitePublicPagePath('en', props.section));
  return {
    htmlAttrs: { lang: props.locale },
    link: [
      { rel: 'canonical', href: props.locale === 'en' ? englishUrl : chineseUrl },
      { rel: 'alternate', hreflang: 'zh-CN', href: chineseUrl },
      { rel: 'alternate', hreflang: 'en', href: englishUrl },
      { rel: 'alternate', hreflang: 'x-default', href: chineseUrl },
    ],
  };
});
</script>

<template>
  <div class="company-website company-information-page" :lang="locale">
    <CompanyWebsitePublicHeader :locale="locale" :current-page="section" />
    <main>
      <CompanyWebsitePublicInformationSection :content="content" :section="section" standalone />
    </main>
    <CompanyWebsitePublicFooter :locale="locale" />
  </div>
</template>
