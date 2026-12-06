<script setup lang="ts">
import { ArrowLeft, ArrowUpRight, Globe2, Menu, X } from '@lucide/vue';
import { getCompanyWebsiteCopy } from '~/data/company-showcase-copy';

const props = withDefaults(defineProps<{
  locale: 'zh-CN' | 'en';
  currentPage: 'products' | 'product-detail';
  productIndexPath?: string;
}>(), {
  productIndexPath: undefined,
});

const content = computed(() => getCompanyWebsiteCopy(props.locale));
const mobileNavigationOpen = ref(false);

function navigationItemPath(itemId: string): string {
  if (itemId === 'products') {
    return props.productIndexPath || (props.locale === 'en' ? '/en/products/' : '/products/');
  }

  return `${props.locale === 'en' ? '/en/' : '/'}#${itemId}`;
}

function closeMobileNavigation(): void {
  mobileNavigationOpen.value = false;
}
</script>

<template>
  <header class="site-header">
    <div class="site-header__inner content-width">
      <a
        class="brand-lockup"
        :href="locale === 'en' ? '/en/' : '/'"
        :aria-label="locale === 'en' ? 'Fujian Fengzhanhong Composites homepage' : '福建风展红复材科技有限公司首页'"
      >
        <img
          class="brand-lockup__mark"
          src="/images/fujian-fengzhanhong-company-wordmark.webp"
          alt=""
          width="720"
          height="159"
        >
        <span class="brand-lockup__caption">COMPOSITE MATERIALS</span>
      </a>

      <nav class="desktop-navigation" :aria-label="content.navigationLabel">
        <a
          v-for="item in content.navigation"
          :key="item.id"
          class="navigation-link"
          :href="navigationItemPath(item.id)"
        >
          {{ item.label }}
        </a>
      </nav>

      <div class="header-actions">
        <NuxtLink
          class="language-switch"
          :to="locale === 'en'
            ? (productIndexPath?.replace(/^\/en/, '') || '/products/')
            : (productIndexPath ? '/en' + productIndexPath : '/en/products/')"
          :lang="locale === 'en' ? 'zh-CN' : 'en'"
        >
          <Globe2 :size="16" :stroke-width="1.7" aria-hidden="true" />
          <span>{{ locale === 'en' ? '中文' : 'English' }}</span>
        </NuxtLink>
        <button
          class="mobile-menu-toggle"
          type="button"
          :aria-label="mobileNavigationOpen ? content.closeNavigationLabel : content.openNavigationLabel"
          :aria-expanded="mobileNavigationOpen"
          :title="mobileNavigationOpen ? content.closeNavigationLabel : content.openNavigationLabel"
          @click="mobileNavigationOpen = !mobileNavigationOpen"
        >
          <X v-if="mobileNavigationOpen" :size="22" aria-hidden="true" />
          <Menu v-else :size="22" aria-hidden="true" />
        </button>
      </div>
    </div>
    <nav
      v-if="mobileNavigationOpen"
      class="mobile-navigation"
      :aria-label="content.navigationLabel"
    >
      <a
        v-for="item in content.navigation"
        :key="item.id"
        :href="navigationItemPath(item.id)"
        @click="closeMobileNavigation"
      >
        {{ item.label }}
        <ArrowUpRight :size="16" :stroke-width="1.7" aria-hidden="true" />
      </a>
    </nav>
    <div class="subpage-trail">
      <div class="content-width">
        <NuxtLink :to="locale === 'en' ? '/en/products/' : '/products/'">
          <ArrowLeft :size="14" aria-hidden="true" />
          {{ locale === 'en' ? 'Product directory' : '产品目录' }}
        </NuxtLink>
      </div>
    </div>
  </header>
</template>
