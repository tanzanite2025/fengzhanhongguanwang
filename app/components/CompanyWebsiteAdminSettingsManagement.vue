<script setup lang="ts">
import { QrCode, Save, Share2, Trash2, UploadCloud } from '@lucide/vue';
import type { CompanyWebsiteSiteSettings } from '~/types/company-product-catalog';

const { authenticated, currentAdminAccount } = useCompanyWebsiteAdminSessionState();
const loading = ref(false);
const saving = ref(false);
const uploading = ref(false);
const errorMessage = ref('');
const statusMessage = ref('');

const settingsForm = reactive<Omit<CompanyWebsiteSiteSettings, 'updatedAt'>>({
  phone: '',
  email: '',
  wechatId: '',
  wechatQrImage: '',
  whatsappUrl: '',
  facebookUrl: '',
  instagramUrl: '',
  youtubeUrl: '',
  linkedinUrl: '',
});

function clearMessages(): void {
  errorMessage.value = '';
  statusMessage.value = '';
}

function getSettingsErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const responseData = (error as { data?: { statusMessage?: string; message?: string } }).data;
    if (responseData?.statusMessage) return responseData.statusMessage;
    if (responseData?.message) return responseData.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return '保存失败，请稍后重试。';
}

async function loadSiteSettings(): Promise<void> {
  loading.value = true;
  clearMessages();
  try {
    const result = await $fetch<{ settings: CompanyWebsiteSiteSettings }>('/api/admin/settings');
    Object.assign(settingsForm, {
      phone: result.settings.phone,
      email: result.settings.email,
      wechatId: result.settings.wechatId,
      wechatQrImage: result.settings.wechatQrImage,
      whatsappUrl: result.settings.whatsappUrl,
      facebookUrl: result.settings.facebookUrl,
      instagramUrl: result.settings.instagramUrl,
      youtubeUrl: result.settings.youtubeUrl,
      linkedinUrl: result.settings.linkedinUrl,
    });
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error && Number(error.statusCode) === 401) {
      authenticated.value = false;
      currentAdminAccount.value = undefined;
    } else {
      errorMessage.value = getSettingsErrorMessage(error);
    }
  } finally {
    loading.value = false;
  }
}

async function uploadWechatQrImage(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  clearMessages();
  uploading.value = true;
  try {
    const formData = new FormData();
    formData.append('image', file);
    const uploaded = await $fetch<{ url: string }>('/api/admin/media', {
      method: 'POST',
      body: formData,
    });
    settingsForm.wechatQrImage = uploaded.url;
    statusMessage.value = '微信二维码已上传，请点击“保存设置”生效。';
  } catch (error) {
    errorMessage.value = getSettingsErrorMessage(error);
  } finally {
    uploading.value = false;
    input.value = '';
  }
}

async function saveSiteSettings(): Promise<void> {
  clearMessages();
  saving.value = true;
  try {
    const result = await $fetch<{ settings: CompanyWebsiteSiteSettings }>('/api/admin/settings', {
      method: 'POST',
      body: { settings: { ...settingsForm } },
    });
    Object.assign(settingsForm, result.settings);
    statusMessage.value = '联系与社交配置已保存，前台图标已同步更新。';
  } catch (error) {
    errorMessage.value = getSettingsErrorMessage(error);
  } finally {
    saving.value = false;
  }
}

onMounted(loadSiteSettings);
</script>

<template>
  <section class="product-admin-catalog">
    <p v-if="errorMessage" class="product-admin-error product-admin-toast">{{ errorMessage }}</p>
    <p v-else-if="statusMessage" class="product-admin-success product-admin-toast">{{ statusMessage }}</p>
    <p v-if="loading" class="product-admin-loading">正在读取联系与社交配置…</p>

    <form class="product-admin-editor" @submit.prevent="saveSiteSettings">
      <div class="product-admin-editor__heading">
        <div>
          <span class="product-admin-kicker">CONTACT & SOCIAL CHANNELS</span>
          <h2>网站联系渠道与社交图标配置</h2>
        </div>
        <Share2 :size="20" aria-hidden="true" />
      </div>

      <p class="product-admin-muted">
        遵循“按需显示”原则：<strong>只要填写了对应渠道信息，前台右下角悬浮栏、页脚与联系板块就会自动亮起对应图标；留空则自动隐藏。</strong>
      </p>

      <section class="product-admin-editor-section">
        <div class="product-admin-editor-section__heading">
          <div>
            <span class="product-admin-kicker">DIRECT CONTACT</span>
            <h3>电话与邮箱</h3>
          </div>
        </div>
        <div class="product-admin-form-grid">
          <label class="product-admin-field">
            <span>联系电话</span>
            <input v-model="settingsForm.phone" placeholder="例如：+86 17350519795">
            <small>前台点击电话图标可一键拨号或复制号码。</small>
          </label>
          <label class="product-admin-field">
            <span>联系邮箱</span>
            <input v-model="settingsForm.email" type="email" placeholder="例如：sales@fengzhanhong.com">
            <small>留空时不在前台显示邮箱图标。</small>
          </label>
        </div>
      </section>

      <section class="product-admin-editor-section">
        <div class="product-admin-editor-section__heading">
          <div>
            <span class="product-admin-kicker">WECHAT QR CODE</span>
            <h3>微信及二维码弹窗</h3>
          </div>
          <div class="product-admin-editor-section__actions">
            <label class="product-admin-upload-button">
              <UploadCloud :size="16" /> {{ uploading ? '正在上传…' : '上传/替换二维码' }}
              <input type="file" accept="image/jpeg,image/png,image/webp" :disabled="uploading" @change="uploadWechatQrImage">
            </label>
            <button
              v-if="settingsForm.wechatQrImage"
              class="product-admin-danger-button"
              type="button"
              @click="settingsForm.wechatQrImage = ''"
            >
              <Trash2 :size="15" /> 清空二维码
            </button>
          </div>
        </div>

        <div class="product-admin-qr-preview-row">
          <div class="product-admin-qr-preview-box">
            <img
              v-if="settingsForm.wechatQrImage"
              :src="settingsForm.wechatQrImage"
              alt="企业微信二维码预览"
              width="140"
              height="140"
            >
            <span v-else class="product-admin-qr-placeholder">
              <QrCode :size="28" aria-hidden="true" />
              <small>未上传</small>
            </span>
          </div>
          <div class="product-admin-form-grid" style="flex: 1;">
            <label class="product-admin-field product-admin-field--full">
              <span>微信号 / 扫码说明（可选）</span>
              <input v-model="settingsForm.wechatId" placeholder="例如：17350519795 或 商务对接微信">
              <small>用户点击前台微信图标时，将在弹出二维码下方一并显示微信号或联系电话。</small>
            </label>
            <label class="product-admin-field product-admin-field--full">
              <span>二维码图片地址</span>
              <input v-model="settingsForm.wechatQrImage" placeholder="上传图片后自动填写，留空则不显示微信图标">
            </label>
          </div>
        </div>
      </section>

      <section class="product-admin-editor-section">
        <div class="product-admin-editor-section__heading">
          <div>
            <span class="product-admin-kicker">SOCIAL MEDIA</span>
            <h3>社交平台主页链接（留空自动隐藏）</h3>
          </div>
        </div>
        <div class="product-admin-form-grid">
          <label class="product-admin-field">
            <span>WhatsApp 联系链接</span>
            <input v-model="settingsForm.whatsappUrl" placeholder="例如：https://wa.me/8617350519795">
          </label>
          <label class="product-admin-field">
            <span>Facebook 主页链接</span>
            <input v-model="settingsForm.facebookUrl" placeholder="例如：https://www.facebook.com/yourpage">
          </label>
          <label class="product-admin-field">
            <span>Instagram 主页链接</span>
            <input v-model="settingsForm.instagramUrl" placeholder="例如：https://www.instagram.com/yourbrand">
          </label>
          <label class="product-admin-field">
            <span>YouTube 频道链接</span>
            <input v-model="settingsForm.youtubeUrl" placeholder="例如：https://www.youtube.com/@yourbrand">
          </label>
          <label class="product-admin-field product-admin-field--full">
            <span>LinkedIn 主页链接</span>
            <input v-model="settingsForm.linkedinUrl" placeholder="例如：https://www.linkedin.com/company/yourbrand">
          </label>
        </div>
      </section>

      <div class="product-admin-editor__footer">
        <span>保存后，官网所有页面将立即按配置显示对应图标。</span>
        <button class="product-admin-primary-button" type="submit" :disabled="saving || uploading">
          <Save :size="16" /> {{ saving ? '正在保存…' : '保存联系与社交配置' }}
        </button>
      </div>
    </form>
  </section>
</template>
