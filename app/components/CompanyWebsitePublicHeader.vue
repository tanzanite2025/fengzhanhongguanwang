<script setup lang="ts">
import { ArrowLeft, ArrowUpRight, Globe2, Menu, X } from '@lucide/vue';
import { getCompanyWebsiteCopy } from '~/data/company-showcase-copy';
import {
  getCompanyWebsitePublicPagePath,
  type CompanyWebsitePublicLocale,
  type CompanyWebsitePublicMainPage,
} from '#shared/company-website-public-route-paths';

const props = defineProps<{
  locale: CompanyWebsitePublicLocale;
  currentPage: CompanyWebsitePublicMainPage | 'policy';
  alternateLanguagePath?: string;
}>();

const content = computed(() => getCompanyWebsiteCopy(props.locale));
const mobileNavigationOpen = ref(false);
const homePath = computed(() => getCompanyWebsitePublicPagePath(props.locale, 'home'));
const catalogPath = computed(() => getCompanyWebsitePublicPagePath(props.locale, 'products'));
const languagePath = computed(() => props.alternateLanguagePath || getCompanyWebsitePublicPagePath(
  props.locale === 'en' ? 'zh-CN' : 'en',
  props.currentPage === 'policy' ? 'home' : props.currentPage,
));
const navigationLinks = computed(() => content.value.navigation.map((item) => ({
  ...item,
  path: getCompanyWebsitePublicPagePath(props.locale, item.id),
})));

function closeCompanyWebsiteMobileNavigation(): void {
  mobileNavigationOpen.value = false;
}
</script>

<template>
  <header class="site-header">
    <div class="site-header__inner content-width">
      <NuxtLink class="brand-lockup" :to="homePath" :aria-label="content.documentTitle">
        <img
          class="brand-lockup__mark"
          src="/images/fujian-fengzhanhong-company-wordmark.webp"
          alt=""
          width="664"
          height="128"
        >
        <span class="brand-lockup__caption">COMPOSITE MATERIALS</span>
      </NuxtLink>

      <nav class="desktop-navigation" :aria-label="content.navigationLabel">
        <NuxtLink
          v-for="item in navigationLinks"
          :key="item.id"
          class="navigation-link"
          :to="item.path"
          :aria-current="item.id === currentPage ? (alternateLanguagePath && item.id === 'products' ? 'true' : 'page') : undefined"
        >
          {{ item.label }}
        </NuxtLink>
      </nav>

      <div class="header-actions">
        <NuxtLink class="language-switch" :to="languagePath" :lang="locale === 'en' ? 'zh-CN' : 'en'">
          <Globe2 :size="16" :stroke-width="1.7" aria-hidden="true" />
          <span>{{ content.languageSwitchLabel }}</span>
        </NuxtLink>
        <button
          class="mobile-menu-toggle"
          type="button"
          :aria-label="mobileNavigationOpen ? content.closeNavigationLabel : content.openNavigationLabel"
          :aria-expanded="mobileNavigationOpen"
          @click="mobileNavigationOpen = !mobileNavigationOpen"
        >
          <X v-if="mobileNavigationOpen" :size="22" aria-hidden="true" />
          <Menu v-else :size="22" aria-hidden="true" />
        </button>
      </div>
    </div>
    <nav v-if="mobileNavigationOpen" class="mobile-navigation" :aria-label="content.navigationLabel">
      <NuxtLink
        v-for="item in navigationLinks"
        :key="item.id"
        :to="item.path"
        @click="closeCompanyWebsiteMobileNavigation"
      >
        {{ item.label }}
        <ArrowUpRight :size="16" :stroke-width="1.7" aria-hidden="true" />
      </NuxtLink>
    </nav>
    <div v-if="currentPage === 'products' && alternateLanguagePath" class="subpage-trail">
      <div class="content-width">
        <NuxtLink :to="catalogPath">
          <ArrowLeft :size="14" aria-hidden="true" />
          {{ locale === 'en' ? 'Product directory' : '产品目录' }}
        </NuxtLink>
      </div>
    </div>
  </header>
</template>
