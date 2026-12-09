<script setup lang="ts">
import {
  ArrowUpRight,
  ExternalLink,
  Eye,
  EyeOff,
  FileDown,
  FolderTree,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Package,
  ScrollText,
  Share2,
  ShieldCheck,
} from '@lucide/vue';
import { companyWebsiteAdminNavigationGroups, companyWebsiteAdminPages } from '~/data/company-website-admin-navigation';
import { getCompanyWebsitePublicPagePath } from '#shared/company-website-public-route-paths';

const route = useRoute();
const {
  authenticated,
  adminConfigured,
  currentAdminAccount,
  loginUsername,
  loginStatusMessage,
} = useCompanyWebsiteAdminSessionState();

const password = ref('');
const showPassword = ref(false);
const saving = ref(false);
const checkingSession = ref(true);
const errorMessage = ref('');
const currentPage = computed(() => Object.values(companyWebsiteAdminPages)
  .find((page) => page.name === route.name) ?? companyWebsiteAdminPages.home);

const adminNavIcons = {
  [companyWebsiteAdminPages.home.name]: LayoutDashboard,
  [companyWebsiteAdminPages.products.name]: Package,
  [companyWebsiteAdminPages.categories.name]: FolderTree,
  [companyWebsiteAdminPages.downloads.name]: FileDown,
  [companyWebsiteAdminPages.inquiries.name]: MessageSquareText,
  [companyWebsiteAdminPages.policies.name]: ScrollText,
  [companyWebsiteAdminPages.settings.name]: Share2,
  [companyWebsiteAdminPages.accounts.name]: ShieldCheck,
} as const;

useSeoMeta({ title: () => `${currentPage.value.title} | 风展红复材`, robots: 'noindex, nofollow' });
useHead({ htmlAttrs: { lang: 'zh-CN' } });

function getAdminErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const responseData = (error as { data?: { statusMessage?: string; message?: string } }).data;
    if (responseData?.statusMessage) return responseData.statusMessage;
    if (responseData?.message) return responseData.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return '后台暂时无法使用，请稍后重试。';
}

async function checkCompanyWebsiteAdminSession(): Promise<void> {
  try {
    const session = await $fetch<{
      authenticated: boolean;
      configured: boolean;
      id: string;
      username: string;
      role: 'owner' | 'admin' | '';
    }>('/api/admin/session');
    adminConfigured.value = session.configured;
    authenticated.value = session.authenticated;
    currentAdminAccount.value = session.authenticated
      ? { id: session.id, username: session.username, role: session.role as 'owner' | 'admin' }
      : undefined;
  } catch (error) {
    errorMessage.value = getAdminErrorMessage(error);
  } finally {
    checkingSession.value = false;
  }
}

async function loginToCompanyWebsiteAdmin(): Promise<void> {
  errorMessage.value = '';
  loginStatusMessage.value = '';
  saving.value = true;
  try {
    const session = await $fetch<{
      id: string;
      username: string;
      role: 'owner' | 'admin';
    }>('/api/admin/login', {
      method: 'POST',
      body: { username: loginUsername.value, password: password.value },
    });
    password.value = '';
    showPassword.value = false;
    currentAdminAccount.value = session;
    authenticated.value = true;
  } catch (error) {
    errorMessage.value = getAdminErrorMessage(error);
  } finally {
    saving.value = false;
  }
}

async function logoutOfCompanyWebsiteAdmin(): Promise<void> {
  errorMessage.value = '';
  await $fetch('/api/admin/logout', { method: 'POST' }).catch((error: unknown) => {
    errorMessage.value = getAdminErrorMessage(error);
  });
  authenticated.value = false;
  currentAdminAccount.value = undefined;
  loginStatusMessage.value = '';
}

onMounted(checkCompanyWebsiteAdminSession);
</script>

<template>
  <main class="product-admin-page">
    <section v-if="checkingSession" class="product-admin-login-shell" aria-live="polite">
      <p class="product-admin-muted">正在检查后台登录状态…</p>
    </section>

    <section v-else-if="!authenticated" class="product-admin-login-shell">
      <div class="product-admin-login-layout">
        <div class="product-admin-login-showcase">
          <div>
            <div class="product-admin-login-brand">
              <img src="/images/fujian-fengzhanhong-company-wordmark.webp" alt="风展红复材" width="664" height="128">
            </div>
            <div class="product-admin-login-showcase__copy">
              <span>COMPOSITE MATERIALS ADMIN</span>
              <h2>官网内容与产品目录<br>统一管理工作台</h2>
              <p>集中维护碳纤维自行车轮组与匹克球拍中英文资料、技术参数、产品画册及管理员安全权限。</p>
            </div>
          </div>
          <p class="product-admin-login-showcase__meta">FUJIAN FENGZHANHONG · WEBSITE CONSOLE</p>
        </div>

        <form class="product-admin-login-card" @submit.prevent="loginToCompanyWebsiteAdmin">
          <span class="product-admin-kicker">FENGZHANHONG / SIGN IN</span>
          <h1>登录管理后台</h1>
          <p class="product-admin-muted">请输入管理员账号与密码，验证通过后进入后台。</p>
          <div v-if="!adminConfigured" class="product-admin-warning">
            后台尚未配置管理员账号。请在部署环境设置 NUXT_ADMIN_USERNAME、NUXT_ADMIN_PASSWORD 和 NUXT_ADMIN_SESSION_SECRET。
          </div>
          <label class="product-admin-field">
            <span>管理员账号</span>
            <input v-model="loginUsername" autocomplete="username" placeholder="请输入账号" required>
          </label>
          <label class="product-admin-field">
            <span>登录密码</span>
            <div class="product-admin-password-wrap">
              <input
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                placeholder="请输入密码"
                required
              >
              <button
                class="product-admin-password-toggle"
                type="button"
                :aria-label="showPassword ? '隐藏密码' : '显示密码'"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" :size="16" aria-hidden="true" />
                <Eye v-else :size="16" aria-hidden="true" />
              </button>
            </div>
          </label>
          <p v-if="errorMessage" class="product-admin-error">{{ errorMessage }}</p>
          <p v-else-if="loginStatusMessage" class="product-admin-success">{{ loginStatusMessage }}</p>
          <button class="product-admin-primary-button" type="submit" :disabled="saving || !adminConfigured">
            {{ saving ? '正在验证并登录…' : '登录管理后台' }}
          </button>
          <NuxtLink class="product-admin-back-link" to="/">
            <ArrowUpRight :size="15" aria-hidden="true" /> 返回官网首页
          </NuxtLink>
        </form>
      </div>
    </section>

    <section v-else class="product-admin-dashboard">
      <header class="product-admin-header">
        <div class="product-admin-header__brand">
          <NuxtLink class="product-admin-header__brand-link" :to="{ name: companyWebsiteAdminPages.home.name }">
            <img src="/images/fujian-fengzhanhong-company-wordmark.webp" alt="风展红复材" width="664" height="128">
          </NuxtLink>
          <div>
            <strong>官网工作台</strong>
            <span class="product-admin-header__role-pill">
              {{ currentAdminAccount?.username }} · {{ currentAdminAccount?.role === 'owner' ? '系统负责人' : '内容管理员' }}
            </span>
          </div>
        </div>
        <div class="product-admin-header__actions">
          <NuxtLink :to="getCompanyWebsitePublicPagePath('zh-CN', 'home')" target="_blank">
            预览官网 <ExternalLink :size="14" aria-hidden="true" />
          </NuxtLink>
          <button type="button" @click="logoutOfCompanyWebsiteAdmin">
            <LogOut :size="14" aria-hidden="true" /> 退出登录
          </button>
        </div>
      </header>

      <div class="product-admin-content">
        <aside class="product-admin-sidebar" aria-label="后台管理导航">
          <NuxtLink :to="{ name: companyWebsiteAdminPages.home.name }" exact-active-class="is-active">
            <component :is="adminNavIcons[companyWebsiteAdminPages.home.name]" :size="16" aria-hidden="true" />
            <span>{{ companyWebsiteAdminPages.home.title }}</span>
          </NuxtLink>
          <template v-for="group in companyWebsiteAdminNavigationGroups" :key="group.title">
            <p>{{ group.title }}</p>
            <NuxtLink v-for="page in group.pages" :key="page.name" :to="{ name: page.name }" exact-active-class="is-active">
              <component :is="adminNavIcons[page.name] || LayoutDashboard" :size="16" aria-hidden="true" />
              <span>{{ page.title }}</span>
            </NuxtLink>
          </template>
        </aside>

        <div class="product-admin-main">
          <div class="product-admin-heading-row">
            <div>
              <span class="product-admin-kicker">WEBSITE ADMIN</span>
              <h1>{{ currentPage.title }}</h1>
              <p>{{ currentPage.description }}</p>
            </div>
          </div>
          <p v-if="errorMessage" class="product-admin-error product-admin-toast">{{ errorMessage }}</p>
          <slot />
        </div>
      </div>
    </section>
  </main>
</template>
