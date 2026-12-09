<script setup lang="ts">
import { ArrowUp, Mail, Phone } from '@lucide/vue';
import { getCompanyWebsiteCopy } from '~/data/company-showcase-copy';
import {
  getCompanyWebsitePublicPagePath,
  getCompanyWebsitePublicPolicyPath,
  type CompanyWebsitePublicLocale,
} from '#shared/company-website-public-route-paths';

const props = defineProps<{
  locale: CompanyWebsitePublicLocale;
}>();

const content = computed(() => getCompanyWebsiteCopy(props.locale));
const isEnglish = computed(() => props.locale === 'en');
const currentYear = new Date().getFullYear();
const { settings, openWechatModal, openPhoneModal } = useCompanyWebsiteSiteSettings();
const { policies } = useCompanyWebsitePolicies(() => props.locale);
const hasWechat = computed(() => Boolean(settings.value.wechatQrImage || settings.value.wechatId));
const navigationLinks = computed(() =>
  content.value.navigation.map((item) => ({
    ...item,
    path: getCompanyWebsitePublicPagePath(props.locale, item.id),
  })),
);
const policyLinks = computed(() =>
  policies.value.map((policy) => ({
    id: policy.id,
    title: policy.title,
    path: getCompanyWebsitePublicPolicyPath(props.locale, policy.slug),
  })),
);
const policyCenterPath = computed(() => getCompanyWebsitePublicPolicyPath(props.locale));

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
          <div class="footer-social-list" :aria-label="isEnglish ? 'Social and contact channels' : '社交与联系渠道'">
            <button
              v-if="hasWechat"
              type="button"
              class="footer-social-btn"
              :title="isEnglish ? 'WeChat QR Code' : '微信二维码'"
              :aria-label="isEnglish ? 'WeChat QR Code' : '微信二维码'"
              @click="openWechatModal"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                <path d="M8.69 4C4.99 4 2 6.53 2 9.65c0 1.8.99 3.4 2.54 4.44l-.63 1.9 2.22-1.11c.81.23 1.67.36 2.56.36.22 0 .43-.01.64-.03-.14-.46-.22-.94-.22-1.44 0-2.79 2.66-5.06 5.95-5.06.27 0 .54.02.8.05C15.27 6.01 12.26 4 8.69 4zm-2.3 4.35a.84.84 0 1 1 0-1.68.84.84 0 0 1 0 1.68zm4.6 0a.84.84 0 1 1 0-1.68.84.84 0 0 1 0 1.68zM15.06 9.8c-2.74 0-4.96 1.87-4.96 4.18 0 2.31 2.22 4.18 4.96 4.18.67 0 1.31-.11 1.9-.31l1.73.87-.49-1.48c1.12-.83 1.82-2 1.82-3.26 0-2.31-2.22-4.18-4.96-4.18zm-1.68 3.32a.72.72 0 1 1 0-1.44.72.72 0 0 1 0 1.44zm3.36 0a.72.72 0 1 1 0-1.44.72.72 0 0 1 0 1.44z" />
              </svg>
            </button>
            <button
              v-if="settings.phone"
              type="button"
              class="footer-social-btn"
              :title="settings.phone"
              :aria-label="settings.phone"
              @click="openPhoneModal"
            >
              <Phone :size="15" aria-hidden="true" />
            </button>
            <a v-if="settings.email" class="footer-social-btn" :href="`mailto:${settings.email}`" :title="settings.email" aria-label="Email">
              <Mail :size="15" aria-hidden="true" />
            </a>
            <a v-if="settings.whatsappUrl" class="footer-social-btn" :href="settings.whatsappUrl" target="_blank" rel="noreferrer" title="WhatsApp" aria-label="WhatsApp">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                <path d="M12.04 2a9.9 9.9 0 0 0-8.57 14.84L2.3 21.1l4.38-1.15A9.9 9.9 0 1 0 12.04 2zm5.79 14.07c-.24.68-1.41 1.3-1.95 1.38-.51.08-1.15.11-1.85-.11-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.29-5.06-4.49-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.24.59.84 2.05.91 2.2.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.14 1.02 2.1 1.34 2.4 1.49.3.15.47.12.65-.08.18-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.35.07.12.07.72-.17 1.4z" />
              </svg>
            </a>
            <a v-if="settings.facebookUrl" class="footer-social-btn" :href="settings.facebookUrl" target="_blank" rel="noreferrer" title="Facebook" aria-label="Facebook">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                <path d="M13.5 21v-7.6h2.55l.38-2.96H13.5V8.55c0-.86.24-1.44 1.47-1.44h1.57V4.46c-.27-.04-1.21-.12-2.3-.12-2.28 0-3.84 1.39-3.84 3.94v2.16H7.8v2.96h2.6V21h3.1z" />
              </svg>
            </a>
            <a v-if="settings.instagramUrl" class="footer-social-btn" :href="settings.instagramUrl" target="_blank" rel="noreferrer" title="Instagram" aria-label="Instagram">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
            </a>
            <a v-if="settings.youtubeUrl" class="footer-social-btn" :href="settings.youtubeUrl" target="_blank" rel="noreferrer" title="YouTube" aria-label="YouTube">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.94C17.93 4.8 12 4.8 12 4.8s-5.93 0-7.64.45A2.75 2.75 0 0 0 2.42 7.2 28.7 28.7 0 0 0 2 12a28.7 28.7 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.94c1.71.45 7.64.45 7.64.45s5.93 0 7.64-.45a2.75 2.75 0 0 0 1.94-1.94A28.7 28.7 0 0 0 22 12a28.7 28.7 0 0 0-.42-4.81zM10 15V9l5.2 3L10 15z" />
              </svg>
            </a>
            <a v-if="settings.linkedinUrl" class="footer-social-btn" :href="settings.linkedinUrl" target="_blank" rel="noreferrer" title="LinkedIn" aria-label="LinkedIn">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM20.44 13.15c0-3.22-1.72-4.72-4.01-4.72-1.85 0-2.68 1.02-3.14 1.73V8.5h-3.37c.04.99 0 11 0 11h3.37v-6.14c0-.33.02-.66.12-.9.26-.66.86-1.34 1.86-1.34 1.31 0 1.84 1 1.84 2.46v5.92h3.37l-.04-6.35Z" />
              </svg>
            </a>
          </div>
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
          <p class="site-footer__col-title">{{ isEnglish ? 'Policies & Compliance' : '政策与合规' }}</p>
          <nav class="site-footer__nav" :aria-label="isEnglish ? 'Policies and compliance' : '政策与合规文档'">
            <NuxtLink v-for="item in policyLinks" :key="item.id" :to="item.path">
              {{ item.title }}
            </NuxtLink>
            <NuxtLink :to="policyCenterPath">
              {{ isEnglish ? 'Policy Center' : '全部政策中心' }}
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
    <CompanyWebsiteContactDock :locale="props.locale" />
  </footer>
</template>
