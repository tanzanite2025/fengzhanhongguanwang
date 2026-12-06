<script setup lang="ts">
import { ArrowUpRight, ExternalLink, LogOut } from '@lucide/vue';

const route = useRoute();
const {
  authenticated,
  adminConfigured,
  currentAdminAccount,
  loginUsername,
  loginStatusMessage,
} = useCompanyWebsiteAdminSessionState();

const password = ref('');
const saving = ref(false);
const checkingSession = ref(true);
const errorMessage = ref('');
const currentAdminRoutePath = computed(() => route.path.replace(/\/+$/, ''));

const currentPage = computed(() => {
  if (currentAdminRoutePath.value === '/admin/accounts') {
    return {
      title: '账号与权限',
      description: '维护当前账号安全，并按角色管理后台访问权限。',
    };
  }
  if (currentAdminRoutePath.value === '/admin/products/categories') {
    return {
      title: '产品分类',
      description: '维护产品目录的分类名称、中英文介绍和展示顺序。',
    };
  }
  return {
    title: '产品资料',
    description: '管理官网展示的产品内容、型号规格和图片。',
  };
});

const isProductManagementPage = computed(() => currentAdminRoutePath.value.startsWith('/admin/products'));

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
      <div class="product-admin-login-brand">
        <img src="/images/fujian-fengzhanhong-company-wordmark.webp" alt="风展红复材" width="720" height="159">
        <p>官网管理后台</p>
      </div>
      <form class="product-admin-login-card" @submit.prevent="loginToCompanyWebsiteAdmin">
        <span class="product-admin-kicker">FENGZHANHONG / WEBSITE ADMIN</span>
        <h1>登录后台</h1>
        <p class="product-admin-muted">登录后管理官网内容和后台账号。</p>
        <div v-if="!adminConfigured" class="product-admin-warning">
          后台尚未配置管理员账号。请在部署环境设置 NUXT_ADMIN_USERNAME、NUXT_ADMIN_PASSWORD 和 NUXT_ADMIN_SESSION_SECRET。
        </div>
        <label class="product-admin-field">
          <span>管理员账号</span>
          <input v-model="loginUsername" autocomplete="username" required>
        </label>
        <label class="product-admin-field">
          <span>密码</span>
          <input v-model="password" type="password" autocomplete="current-password" required>
        </label>
        <p v-if="errorMessage" class="product-admin-error">{{ errorMessage }}</p>
        <p v-else-if="loginStatusMessage" class="product-admin-success">{{ loginStatusMessage }}</p>
        <button class="product-admin-primary-button" type="submit" :disabled="saving || !adminConfigured">
          {{ saving ? '正在登录…' : '登录管理后台' }}
        </button>
        <NuxtLink class="product-admin-back-link" to="/">
          <ArrowUpRight :size="15" aria-hidden="true" /> 返回官网
        </NuxtLink>
      </form>
    </section>

    <section v-else class="product-admin-dashboard">
      <header class="product-admin-header">
        <div class="product-admin-header__brand">
          <img src="/images/fujian-fengzhanhong-company-wordmark.webp" alt="风展红复材" width="720" height="159">
          <div><strong>官网管理</strong><span>{{ currentAdminAccount?.username }}</span></div>
        </div>
        <div class="product-admin-header__actions">
          <NuxtLink v-if="isProductManagementPage" to="/products/" target="_blank">
            预览官网产品 <ExternalLink :size="14" aria-hidden="true" />
          </NuxtLink>
          <button type="button" @click="logoutOfCompanyWebsiteAdmin">
            <LogOut :size="15" aria-hidden="true" /> 退出登录
          </button>
        </div>
      </header>

      <div class="product-admin-content">
        <aside class="product-admin-sidebar" aria-label="后台管理导航">
          <p>内容管理</p>
          <NuxtLink to="/admin/products" :class="{ 'is-active': currentAdminRoutePath === '/admin/products' }">
            产品资料
          </NuxtLink>
          <NuxtLink to="/admin/products/categories" :class="{ 'is-active': currentAdminRoutePath === '/admin/products/categories' }">
            产品分类
          </NuxtLink>
          <p>系统管理</p>
          <NuxtLink to="/admin/accounts" :class="{ 'is-active': currentAdminRoutePath === '/admin/accounts' }">
            账号与权限
          </NuxtLink>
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
