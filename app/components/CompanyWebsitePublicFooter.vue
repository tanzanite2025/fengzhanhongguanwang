<script setup lang="ts">
import { ArrowUp } from '@lucide/vue';
import { getCompanyWebsiteCopy } from '~/data/company-showcase-copy';
import {
  getCompanyWebsitePublicPagePath,
  type CompanyWebsitePublicLocale,
} from '#shared/company-website-public-route-paths';

const props = defineProps<{
  locale: CompanyWebsitePublicLocale;
}>();

const content = computed(() => getCompanyWebsiteCopy(props.locale));
const currentYear = new Date().getFullYear();
const navigationLinks = computed(() =>
  content.value.navigation.map((item) => ({
    ...item,
    path: getCompanyWebsitePublicPagePath(props.locale, item.id),
  })),
);

function scrollToPageTop(): void {
  if (import.meta.client) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
</script>

<template>
  <footer class="site-footer">
    <div class="content-width">
      <div class="site-footer__grid">
        <div class="site-footer__brand-block">
          <p class="site-footer__brand">{{ content.contact.companyName }}</p>
          <p class="site-footer__summary">{{ content.footer.companySummary }}</p>
          <span class="site-footer__tag">CARBON COMPOSITES · OEM / ODM</span>
        </div>

        <div>
          <p class="site-footer__col-title">{{ content.navigationLabel }}</p>
          <nav class="site-footer__nav" :aria-label="content.navigationLabel">
            <NuxtLink v-for="item in navigationLinks" :key="item.id" :to="item.path">
              {{ item.label }}
            </NuxtLink>
          </nav>
        </div>

        <div>
          <p class="site-footer__col-title">{{ content.contact.addressLabel }}</p>
          <address class="site-footer__address">{{ content.contact.address }}</address>
        </div>
      </div>

      <div class="site-footer__bottom">
        <p class="site-footer__copyright">
          © {{ currentYear }} {{ content.contact.companyName }} · {{ content.footer.copyright }}
        </p>
        <button
          class="back-to-top"
          type="button"
          :aria-label="content.footer.backToTopLabel"
          @click="scrollToPageTop"
        >
          {{ content.footer.backToTopLabel }}
          <ArrowUp :size="15" :stroke-width="1.8" aria-hidden="true" />
        </button>
      </div>
    </div>
  </footer>
</template>
