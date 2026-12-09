<script setup lang="ts">
import { Check, Copy, Mail, Phone, X } from '@lucide/vue';
import type { CompanyWebsitePublicLocale } from '#shared/company-website-public-route-paths';

const props = defineProps<{
  locale: CompanyWebsitePublicLocale;
}>();

const isEnglish = computed(() => props.locale === 'en');
const {
  settings,
  activeContactModal,
  openWechatModal,
  openPhoneModal,
  closeContactModal,
} = useCompanyWebsiteSiteSettings();

const copiedPhone = ref(false);
const hasWechat = computed(() => Boolean(settings.value.wechatQrImage || settings.value.wechatId));
const hasAnyChannel = computed(() => Boolean(
  hasWechat.value
  || settings.value.phone
  || settings.value.email
  || settings.value.whatsappUrl
  || settings.value.facebookUrl
  || settings.value.instagramUrl
  || settings.value.youtubeUrl
  || settings.value.linkedinUrl,
));

const normalizedTelHref = computed(() => `tel:${settings.value.phone.replace(/[^\d+]/g, '')}`);

async function copyPhoneNumber(): Promise<void> {
  if (!import.meta.client || !settings.value.phone) return;
  try {
    await navigator.clipboard.writeText(settings.value.phone);
    copiedPhone.value = true;
    window.setTimeout(() => {
      copiedPhone.value = false;
    }, 2000);
  } catch {
    copiedPhone.value = false;
  }
}

function handleEscapeKey(event: KeyboardEvent): void {
  if (event.key === 'Escape' && activeContactModal.value) {
    closeContactModal();
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleEscapeKey);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleEscapeKey);
});
</script>

<template>
  <aside
    v-if="hasAnyChannel"
    class="floating-contact-dock"
    :aria-label="isEnglish ? 'Quick contact channels' : '快捷联系渠道'"
  >
    <button
      v-if="hasWechat"
      type="button"
      class="floating-contact-dock__item floating-contact-dock__item--wechat"
      :title="isEnglish ? 'WeChat QR Code' : '微信扫码咨询'"
      :aria-label="isEnglish ? 'Open WeChat QR code' : '打开微信二维码'"
      @click="openWechatModal"
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
        <path d="M8.69 4C4.99 4 2 6.53 2 9.65c0 1.8.99 3.4 2.54 4.44l-.63 1.9 2.22-1.11c.81.23 1.67.36 2.56.36.22 0 .43-.01.64-.03-.14-.46-.22-.94-.22-1.44 0-2.79 2.66-5.06 5.95-5.06.27 0 .54.02.8.05C15.27 6.01 12.26 4 8.69 4zm-2.3 4.35a.84.84 0 1 1 0-1.68.84.84 0 0 1 0 1.68zm4.6 0a.84.84 0 1 1 0-1.68.84.84 0 0 1 0 1.68zM15.06 9.8c-2.74 0-4.96 1.87-4.96 4.18 0 2.31 2.22 4.18 4.96 4.18.67 0 1.31-.11 1.9-.31l1.73.87-.49-1.48c1.12-.83 1.82-2 1.82-3.26 0-2.31-2.22-4.18-4.96-4.18zm-1.68 3.32a.72.72 0 1 1 0-1.44.72.72 0 0 1 0 1.44zm3.36 0a.72.72 0 1 1 0-1.44.72.72 0 0 1 0 1.44z" />
      </svg>
      <span>{{ isEnglish ? 'WeChat' : '微信' }}</span>
    </button>

    <button
      v-if="settings.phone"
      type="button"
      class="floating-contact-dock__item"
      :title="settings.phone"
      :aria-label="isEnglish ? 'View phone number' : '查看联系电话'"
      @click="openPhoneModal"
    >
      <Phone :size="18" :stroke-width="1.9" aria-hidden="true" />
      <span>{{ isEnglish ? 'Call' : '电话' }}</span>
    </button>

    <a
      v-if="settings.email"
      class="floating-contact-dock__item"
      :href="`mailto:${settings.email}`"
      :title="settings.email"
      :aria-label="isEnglish ? 'Send email' : '发送邮件'"
    >
      <Mail :size="18" :stroke-width="1.9" aria-hidden="true" />
      <span>{{ isEnglish ? 'Email' : '邮箱' }}</span>
    </a>

    <a
      v-if="settings.whatsappUrl"
      class="floating-contact-dock__item"
      :href="settings.whatsappUrl"
      target="_blank"
      rel="noreferrer"
      title="WhatsApp"
      aria-label="WhatsApp"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
        <path d="M12.04 2a9.9 9.9 0 0 0-8.57 14.84L2.3 21.1l4.38-1.15A9.9 9.9 0 1 0 12.04 2zm5.79 14.07c-.24.68-1.41 1.3-1.95 1.38-.51.08-1.15.11-1.85-.11-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.29-5.06-4.49-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.24.59.84 2.05.91 2.2.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.14 1.02 2.1 1.34 2.4 1.49.3.15.47.12.65-.08.18-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.35.07.12.07.72-.17 1.4z" />
      </svg>
      <span>WhatsApp</span>
    </a>

    <a
      v-if="settings.facebookUrl"
      class="floating-contact-dock__item"
      :href="settings.facebookUrl"
      target="_blank"
      rel="noreferrer"
      title="Facebook"
      aria-label="Facebook"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
        <path d="M13.5 21v-7.6h2.55l.38-2.96H13.5V8.55c0-.86.24-1.44 1.47-1.44h1.57V4.46c-.27-.04-1.21-.12-2.3-.12-2.28 0-3.84 1.39-3.84 3.94v2.16H7.8v2.96h2.6V21h3.1z" />
      </svg>
      <span>Facebook</span>
    </a>

    <a
      v-if="settings.instagramUrl"
      class="floating-contact-dock__item"
      :href="settings.instagramUrl"
      target="_blank"
      rel="noreferrer"
      title="Instagram"
      aria-label="Instagram"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
      <span>Instagram</span>
    </a>

    <a
      v-if="settings.youtubeUrl"
      class="floating-contact-dock__item"
      :href="settings.youtubeUrl"
      target="_blank"
      rel="noreferrer"
      title="YouTube"
      aria-label="YouTube"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
        <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.94C17.93 4.8 12 4.8 12 4.8s-5.93 0-7.64.45A2.75 2.75 0 0 0 2.42 7.2 28.7 28.7 0 0 0 2 12a28.7 28.7 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.94c1.71.45 7.64.45 7.64.45s5.93 0 7.64-.45a2.75 2.75 0 0 0 1.94-1.94A28.7 28.7 0 0 0 22 12a28.7 28.7 0 0 0-.42-4.81zM10 15V9l5.2 3L10 15z" />
      </svg>
      <span>YouTube</span>
    </a>

    <a
      v-if="settings.linkedinUrl"
      class="floating-contact-dock__item"
      :href="settings.linkedinUrl"
      target="_blank"
      rel="noreferrer"
      title="LinkedIn"
      aria-label="LinkedIn"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
        <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM20.44 13.15c0-3.22-1.72-4.72-4.01-4.72-1.85 0-2.68 1.02-3.14 1.73V8.5h-3.37c.04.99 0 11 0 11h3.37v-6.14c0-.33.02-.66.12-.9.26-.66.86-1.34 1.86-1.34 1.31 0 1.84 1 1.84 2.46v5.92h3.37l-.04-6.35Z" />
      </svg>
      <span>LinkedIn</span>
    </a>
  </aside>

  <Teleport to="body">
    <div
      v-if="activeContactModal"
      class="contact-modal-backdrop"
      role="dialog"
      aria-modal="true"
      :aria-label="activeContactModal === 'wechat' ? (isEnglish ? 'WeChat QR Code' : '微信二维码') : (isEnglish ? 'Contact Phone' : '联系电话')"
      @click.self="closeContactModal"
    >
      <div class="contact-modal-card">
        <button
          type="button"
          class="contact-modal-close"
          :aria-label="isEnglish ? 'Close' : '关闭'"
          @click="closeContactModal"
        >
          <X :size="18" aria-hidden="true" />
        </button>

        <template v-if="activeContactModal === 'wechat'">
          <span class="contact-modal-kicker">WECHAT / OFFICIAL CONTACT</span>
          <h3>{{ isEnglish ? 'Scan via WeChat' : '微信扫码添加联系' }}</h3>
          <p class="contact-modal-subtitle">
            {{ isEnglish ? 'Fujian Fengzhanhong Composite Materials' : '福建风展红复材科技有限公司商务对接' }}
          </p>
          <div v-if="settings.wechatQrImage" class="contact-modal-qr-frame">
            <img
              :src="settings.wechatQrImage"
              :alt="isEnglish ? 'Fengzhanhong WeChat QR code' : '风展红复材微信二维码'"
              width="240"
              height="240"
            >
          </div>
          <div class="contact-modal-meta">
            <p v-if="settings.wechatId">
              <span>{{ isEnglish ? 'WeChat ID' : '微信号' }}</span>
              <strong>{{ settings.wechatId }}</strong>
            </p>
            <p v-if="settings.phone">
              <span>{{ isEnglish ? 'Tel' : '联系电话' }}</span>
              <strong>{{ settings.phone }}</strong>
            </p>
          </div>
        </template>

        <template v-else-if="activeContactModal === 'phone'">
          <span class="contact-modal-kicker">DIRECT TELEPHONE</span>
          <h3>{{ isEnglish ? 'Call Our Factory Team' : '电话联系风展红团队' }}</h3>
          <p class="contact-modal-phone-value">{{ settings.phone }}</p>
          <div class="contact-modal-phone-actions">
            <a class="button button--accent" :href="normalizedTelHref">
              <Phone :size="16" aria-hidden="true" />
              {{ isEnglish ? 'Dial now' : '直接拨号' }}
            </a>
            <button type="button" class="contact-modal-copy-btn" @click="copyPhoneNumber">
              <Check v-if="copiedPhone" :size="16" aria-hidden="true" />
              <Copy v-else :size="16" aria-hidden="true" />
              {{ copiedPhone ? (isEnglish ? 'Copied' : '已复制号码') : (isEnglish ? 'Copy number' : '复制号码') }}
            </button>
          </div>
        </template>
      </div>
    </div>
  </Teleport>
</template>
