<script setup lang="ts">
import { Check, CheckCircle2, Copy, Mail, MapPin, MessageSquarePlus, Phone, Send, X } from '@lucide/vue';
import type { CompanyWebsitePublicLocale } from '#shared/company-website-public-route-paths';
import { getCompanyWebsiteCopy } from '~/data/company-showcase-copy';

const props = defineProps<{
  locale: CompanyWebsitePublicLocale;
}>();

const route = useRoute();
const isEnglish = computed(() => props.locale === 'en');
const siteCopy = computed(() => getCompanyWebsiteCopy(props.locale));
const {
  settings,
  activeContactModal,
  inquiryProductInterest,
  openWechatModal,
  openPhoneModal,
  openInquiryModal,
  closeContactModal,
} = useCompanyWebsiteSiteSettings();

const copiedPhone = ref(false);
const hasWechat = computed(() => Boolean(settings.value.wechatQrImage || settings.value.wechatId));
const normalizedTelHref = computed(() => `tel:${settings.value.phone.replace(/[^\d+]/g, '')}`);

const inquiryForm = reactive({
  name: '',
  company: '',
  phone: '',
  email: '',
  productInterest: '',
  message: '',
  websiteTrap: '',
});
const submittingInquiry = ref(false);
const inquiryErrorMessage = ref('');
const inquirySubmittedId = ref('');

watch(
  () => [activeContactModal.value, inquiryProductInterest.value] as const,
  ([modalMode, prefillProduct]) => {
    if (modalMode === 'inquiry') {
      inquiryForm.productInterest = prefillProduct;
      inquiryErrorMessage.value = '';
      inquirySubmittedId.value = '';
    }
  },
);

function resetInquiryForAnother(): void {
  inquirySubmittedId.value = '';
  inquiryErrorMessage.value = '';
  inquiryForm.message = '';
}

function getInquirySubmitErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const responseData = (error as { data?: { statusMessage?: string; message?: string } }).data;
    if (responseData?.statusMessage) return responseData.statusMessage;
    if (responseData?.message) return responseData.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return isEnglish.value
    ? 'Unable to submit right now. Please contact us directly by phone or WeChat.'
    : '提交暂时失败，您也可以直接拨打上方电话或微信扫码联系我们。';
}

async function submitInquiryForm(): Promise<void> {
  inquiryErrorMessage.value = '';
  submittingInquiry.value = true;
  try {
    const result = await $fetch<{ submitted: boolean; id: string }>('/api/public/inquiries', {
      method: 'POST',
      body: {
        ...inquiryForm,
        locale: props.locale,
        sourcePage: route.fullPath || '/',
      },
    });
    inquirySubmittedId.value = result.id;
    inquiryForm.name = '';
    inquiryForm.company = '';
    inquiryForm.phone = '';
    inquiryForm.email = '';
    inquiryForm.message = '';
  } catch (error) {
    inquiryErrorMessage.value = getInquirySubmitErrorMessage(error);
  } finally {
    submittingInquiry.value = false;
  }
}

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
    class="floating-contact-dock"
    :aria-label="isEnglish ? 'Quick contact channels' : '快捷联系渠道'"
  >
    <button
      type="button"
      class="floating-contact-dock__item floating-contact-dock__item--inquiry"
      :title="isEnglish ? 'Inquiry / Request Quote' : '合作留言 / 询盘报价'"
      :aria-label="isEnglish ? 'Open contact and inquiry form' : '打开联系与留资表单'"
      @click="openInquiryModal()"
    >
      <MessageSquarePlus :size="18" :stroke-width="1.9" aria-hidden="true" />
      <span>{{ isEnglish ? 'Inquiry' : '留言' }}</span>
    </button>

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
      :aria-label="
        activeContactModal === 'inquiry'
          ? (isEnglish ? 'Contact & Inquiry Form' : '联系风展红与合作留资')
          : activeContactModal === 'wechat'
            ? (isEnglish ? 'WeChat QR Code' : '微信二维码')
            : (isEnglish ? 'Contact Phone' : '联系电话')
      "
      @click.self="closeContactModal"
    >
      <div v-if="activeContactModal === 'inquiry'" class="contact-inquiry-modal">
        <button
          type="button"
          class="contact-modal-close"
          :aria-label="isEnglish ? 'Close' : '关闭'"
          @click="closeContactModal"
        >
          <X :size="18" aria-hidden="true" />
        </button>

        <div class="contact-inquiry-modal__info">
          <div>
            <span class="contact-inquiry-kicker">DIRECT FACTORY CONTACT</span>
            <h3>{{ siteCopy.contact.companyName }}</h3>
            <p class="contact-inquiry-modal__lead">
              {{
                isEnglish
                  ? 'Reach our engineering & sales team directly via phone, WeChat, email, or leave your project brief on the right.'
                  : '欢迎直接通过右侧表单留下您的联系信息，或通过以下工厂官方联系方式与我们实时对接选型、打样及报价。'
              }}
            </p>
          </div>

          <div class="contact-inquiry-channels">
            <div v-if="settings.phone" class="contact-inquiry-channel-item">
              <span>{{ isEnglish ? 'Phone / WeChat' : '联系电话 / 微信' }}</span>
              <div class="contact-inquiry-channel-row">
                <a :href="normalizedTelHref">{{ settings.phone }}</a>
                <button type="button" class="contact-inquiry-copy-chip" @click="copyPhoneNumber">
                  <Check v-if="copiedPhone" :size="13" aria-hidden="true" />
                  <Copy v-else :size="13" aria-hidden="true" />
                  {{ copiedPhone ? (isEnglish ? 'Copied' : '已复制') : (isEnglish ? 'Copy' : '复制') }}
                </button>
              </div>
            </div>

            <div v-if="settings.email" class="contact-inquiry-channel-item">
              <span>{{ isEnglish ? 'Email' : '联系邮箱' }}</span>
              <a :href="`mailto:${settings.email}`">{{ settings.email }}</a>
            </div>

            <div class="contact-inquiry-channel-item">
              <span>{{ siteCopy.contact.addressLabel }}</span>
              <p class="contact-inquiry-address">
                <MapPin :size="14" aria-hidden="true" />
                <span>{{ siteCopy.contact.address }}</span>
              </p>
            </div>
          </div>

          <div v-if="hasWechat && settings.wechatQrImage" class="contact-inquiry-qr-box">
            <img
              :src="settings.wechatQrImage"
              :alt="isEnglish ? 'Fengzhanhong WeChat QR Code' : '风展红微信二维码'"
              width="120"
              height="120"
            >
            <div>
              <strong>{{ isEnglish ? 'Scan via WeChat' : '微信扫码添加商务对接' }}</strong>
              <p>{{ settings.wechatId ? `${isEnglish ? 'ID' : '微信号'}: ${settings.wechatId}` : settings.phone }}</p>
            </div>
          </div>
        </div>

        <div class="contact-inquiry-modal__form-pane">
          <template v-if="inquirySubmittedId">
            <div class="contact-inquiry-success">
              <span class="contact-inquiry-success__icon" aria-hidden="true">
                <CheckCircle2 :size="36" :stroke-width="1.8" />
              </span>
              <h3>{{ isEnglish ? 'Inquiry Received' : '已收到您的合作意向' }}</h3>
              <p>
                {{
                  isEnglish
                    ? 'Thank you for reaching out. Our engineering and sales team will review your inquiry and follow up shortly.'
                    : '感谢您的留言，风展红业务与技术团队会尽快通过您预留的电话、微信或邮箱与您联系。'
                }}
              </p>
              <div class="contact-inquiry-success__actions">
                <button type="button" class="button button--accent" @click="closeContactModal">
                  {{ isEnglish ? 'Done' : '关闭窗口' }}
                </button>
                <button type="button" class="contact-modal-copy-btn" @click="resetInquiryForAnother">
                  {{ isEnglish ? 'Send another inquiry' : '再提交一条需求' }}
                </button>
              </div>
            </div>
          </template>

          <form v-else class="contact-inquiry-form" @submit.prevent="submitInquiryForm">
            <span class="contact-modal-kicker">{{ isEnglish ? 'PROJECT INQUIRY' : 'ONLINE INQUIRY · 在线留言' }}</span>
            <h3>{{ isEnglish ? 'Tell Us About Your Requirements' : '留下您的联系方式与需求' }}</h3>

            <div class="contact-inquiry-form__honeypot" aria-hidden="true">
              <label>
                Website
                <input v-model="inquiryForm.websiteTrap" type="text" tabindex="-1" autocomplete="off">
              </label>
            </div>

            <div class="contact-inquiry-form__grid">
              <label class="contact-inquiry-field">
                <span>{{ isEnglish ? 'Your Name *' : '您的称呼 *' }}</span>
                <input
                  v-model="inquiryForm.name"
                  required
                  maxlength="80"
                  :placeholder="isEnglish ? 'e.g. Alex Chen' : '例如：陈先生 / 李小姐'"
                >
              </label>

              <label class="contact-inquiry-field">
                <span>{{ isEnglish ? 'Company / Brand' : '公司 / 品牌名称' }}</span>
                <input
                  v-model="inquiryForm.company"
                  maxlength="120"
                  :placeholder="isEnglish ? 'Optional' : '选填'"
                >
              </label>

              <label class="contact-inquiry-field">
                <span>{{ isEnglish ? 'Phone / WeChat / WhatsApp' : '电话 / 微信号 / WhatsApp' }}</span>
                <input
                  v-model="inquiryForm.phone"
                  maxlength="80"
                  :placeholder="isEnglish ? 'Phone or messaging ID' : '方便我们添加或回电'"
                >
              </label>

              <label class="contact-inquiry-field">
                <span>{{ isEnglish ? 'Email Address' : '电子邮箱' }}</span>
                <input
                  v-model="inquiryForm.email"
                  type="email"
                  maxlength="160"
                  placeholder="name@company.com"
                >
              </label>
            </div>

            <p class="contact-inquiry-form__hint">
              {{ isEnglish ? '* Provide at least one contact method (Phone/WeChat or Email).' : '* 电话 / 微信 与 电子邮箱 至少填写其中一项。' }}
            </p>

            <label class="contact-inquiry-field">
              <span>{{ isEnglish ? 'Interested Model / Product' : '意向产品 / 型号' }}</span>
              <input
                v-model="inquiryForm.productInterest"
                maxlength="160"
                :placeholder="isEnglish ? 'e.g. R45 Carbon Rim / OEM Wheelset' : '例如：R45 碳纤维车圈 / OEM 定制'"
              >
            </label>

            <label class="contact-inquiry-field">
              <span>{{ isEnglish ? 'Project Details / Quantity *' : '合作需求说明 *' }}</span>
              <textarea
                v-model="inquiryForm.message"
                required
                rows="3"
                maxlength="2000"
                :placeholder="
                  isEnglish
                    ? 'Rim depth, internal width, layup version, estimated order volume, or sample requests...'
                    : '请简述框高、内宽、孔数、表面工艺、预计数量或打样需求…'
                "
              />
            </label>

            <p v-if="inquiryErrorMessage" class="contact-inquiry-form__error" role="alert">
              {{ inquiryErrorMessage }}
            </p>

            <button class="button button--accent contact-inquiry-form__submit" type="submit" :disabled="submittingInquiry">
              <Send :size="16" aria-hidden="true" />
              {{ submittingInquiry ? (isEnglish ? 'Submitting…' : '正在提交…') : (isEnglish ? 'Submit Inquiry' : '提交合作意向') }}
            </button>
          </form>
        </div>
      </div>

      <div v-else class="contact-modal-card">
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
