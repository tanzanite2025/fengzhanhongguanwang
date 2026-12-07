<script setup lang="ts">
import { KeyRound, Plus, Save, ShieldCheck, Trash2, UserRound } from '@lucide/vue';
import type {
  CompanyWebsiteAdminAccount,
  CompanyWebsiteAdminAccountPayload,
} from '~/types/company-product-catalog';

const props = defineProps<{
  currentAccount: Pick<CompanyWebsiteAdminAccount, 'id' | 'username' | 'role'>;
}>();

const emit = defineEmits<{
  passwordChanged: [];
  sessionExpired: [];
}>();

const accounts = ref<CompanyWebsiteAdminAccount[]>([]);
const selectedAccountId = ref('');
const isCreatingAccount = ref(false);
const saving = ref(false);
const loading = ref(false);
const accountListError = ref('');
const errorMessage = ref('');
const statusMessage = ref('');
const accountForm = reactive({
  username: '',
  password: '',
  role: 'admin' as 'owner' | 'admin',
  status: 'active' as 'active' | 'disabled',
});
const passwordForm = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
});

const selectedAccount = computed(() =>
  accounts.value.find((account) => account.id === selectedAccountId.value),
);
const selectedAccountIsCurrent = computed(() =>
  selectedAccountId.value === props.currentAccount.id,
);

function showAccountManagementError(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const responseData = (error as { data?: { statusMessage?: string; message?: string } }).data;
    if (responseData?.statusMessage) return responseData.statusMessage;
    if (responseData?.message) return responseData.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return '账号操作失败，请稍后重试。';
}

async function refreshCompanyWebsiteAdminAccounts(): Promise<void> {
  if (loading.value) return;
  loading.value = true;
  accountListError.value = '';
  try {
    const result = await $fetch<CompanyWebsiteAdminAccountPayload>('/api/admin/accounts', {
      retry: 1,
      retryDelay: 500,
    });
    accounts.value = result.accounts;
    if (selectedAccountId.value && !accounts.value.some((account) => account.id === selectedAccountId.value)) {
      selectedAccountId.value = '';
      isCreatingAccount.value = false;
    }
  } catch (error) {
    const statusCode = error && typeof error === 'object' && 'statusCode' in error
      ? error.statusCode
      : undefined;
    if (statusCode === 401) {
      emit('sessionExpired');
      return;
    }
    accountListError.value = statusCode
      ? '暂时无法读取后台账号，请重试。'
      : '未能连接到服务器，请检查网络后重试。';
  } finally {
    loading.value = false;
  }
}

function startCreatingCompanyWebsiteAdminAccount(): void {
  errorMessage.value = '';
  statusMessage.value = '';
  isCreatingAccount.value = true;
  selectedAccountId.value = '';
  Object.assign(accountForm, {
    username: '',
    password: '',
    role: 'admin',
    status: 'active',
  });
}

function selectCompanyWebsiteAdminAccount(account: CompanyWebsiteAdminAccount): void {
  errorMessage.value = '';
  statusMessage.value = '';
  isCreatingAccount.value = false;
  selectedAccountId.value = account.id;
  Object.assign(accountForm, {
    username: account.username,
    password: '',
    role: account.role,
    status: account.status,
  });
}

async function saveCompanyWebsiteAdminAccount(): Promise<void> {
  errorMessage.value = '';
  statusMessage.value = '';
  saving.value = true;
  const creatingAccount = isCreatingAccount.value;
  try {
    const values = {
      username: accountForm.username,
      role: accountForm.role,
      status: accountForm.status,
      ...(accountForm.password ? { password: accountForm.password } : {}),
    };
    const result = await $fetch<{ accounts: CompanyWebsiteAdminAccount[] }>('/api/admin/accounts', {
      method: 'POST',
      body: {
        operation: isCreatingAccount.value ? 'create' : 'update',
        id: isCreatingAccount.value ? undefined : selectedAccountId.value,
        values,
      },
    });
    accounts.value = result.accounts;
    const matchingAccount = result.accounts.find((account) =>
      account.username.toLocaleLowerCase() === accountForm.username.trim().toLocaleLowerCase(),
    );
    if (matchingAccount) selectCompanyWebsiteAdminAccount(matchingAccount);
    accountForm.password = '';
    statusMessage.value = creatingAccount ? '管理员账号已创建。' : '账号资料已更新。';
    isCreatingAccount.value = false;
  } catch (error) {
    errorMessage.value = showAccountManagementError(error);
  } finally {
    saving.value = false;
  }
}

async function deleteCompanyWebsiteAdminAccount(): Promise<void> {
  const account = selectedAccount.value;
  if (!account || selectedAccountIsCurrent.value) return;
  if (!window.confirm('确定永久删除账号“' + account.username + '”？该操作无法撤销。')) return;

  errorMessage.value = '';
  statusMessage.value = '';
  saving.value = true;
  try {
    const result = await $fetch<{ accounts: CompanyWebsiteAdminAccount[] }>('/api/admin/accounts', {
      method: 'POST',
      body: { operation: 'delete', id: account.id },
    });
    accounts.value = result.accounts;
    selectedAccountId.value = '';
    statusMessage.value = '后台账号已删除。';
  } catch (error) {
    errorMessage.value = showAccountManagementError(error);
  } finally {
    saving.value = false;
  }
}

async function changeOwnCompanyWebsiteAdminPassword(): Promise<void> {
  errorMessage.value = '';
  statusMessage.value = '';
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    errorMessage.value = '两次输入的新密码不一致。';
    return;
  }

  saving.value = true;
  try {
    await $fetch('/api/admin/password', {
      method: 'POST',
      body: {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      },
    });
    passwordForm.currentPassword = '';
    passwordForm.newPassword = '';
    passwordForm.confirmPassword = '';
    emit('passwordChanged');
  } catch (error) {
    errorMessage.value = showAccountManagementError(error);
  } finally {
    saving.value = false;
  }
}

onMounted(refreshCompanyWebsiteAdminAccounts);
</script>

<template>
  <section class="product-admin-account-panel">
    <div class="product-admin-account-heading">
      <div>
        <span class="product-admin-kicker">SECURITY & ACCESS</span>
        <h2>账号与安全</h2>
        <p>当前账号：<strong>{{ currentAccount.username }}</strong> · {{ currentAccount.role === 'owner' ? '系统负责人' : '内容管理员' }}</p>
      </div>
      <ShieldCheck :size="25" stroke-width="1.6" aria-hidden="true" />
    </div>

    <p v-if="errorMessage" class="product-admin-error product-admin-toast">{{ errorMessage }}</p>
    <p v-else-if="statusMessage" class="product-admin-success product-admin-toast">{{ statusMessage }}</p>
    <div v-if="accountListError" class="product-admin-error product-admin-toast">
      <p role="alert">{{ accountListError }}</p>
      <button class="product-admin-secondary-button" type="button" @click="refreshCompanyWebsiteAdminAccounts">
        重新加载账号
      </button>
    </div>

    <div class="product-admin-security-card">
      <div class="product-admin-security-card__heading">
        <span class="product-admin-security-icon"><KeyRound :size="18" aria-hidden="true" /></span>
        <div><h3>修改我的密码</h3><p>密码至少 12 位。修改后需要使用新密码重新登录。</p></div>
      </div>
      <form class="product-admin-form-grid" @submit.prevent="changeOwnCompanyWebsiteAdminPassword">
        <label class="product-admin-field">
          <span>当前密码</span>
          <input v-model="passwordForm.currentPassword" type="password" autocomplete="current-password" required>
        </label>
        <label class="product-admin-field">
          <span>新密码</span>
          <input v-model="passwordForm.newPassword" type="password" autocomplete="new-password" minlength="12" maxlength="128" required>
        </label>
        <label class="product-admin-field">
          <span>确认新密码</span>
          <input v-model="passwordForm.confirmPassword" type="password" autocomplete="new-password" minlength="12" maxlength="128" required>
        </label>
        <div class="product-admin-account-action">
          <button class="product-admin-primary-button" type="submit" :disabled="saving">
            <Save :size="16" aria-hidden="true" /> {{ saving ? '正在保存…' : '更新密码' }}
          </button>
        </div>
      </form>
    </div>

    <div v-if="currentAccount.role === 'owner'" class="product-admin-account-workspace">
      <aside class="product-admin-account-list">
        <div class="product-admin-list-panel__heading">
          <strong>后台账号 <span>{{ accounts.length }}</span></strong>
          <button class="product-admin-list-add-button" type="button" @click="startCreatingCompanyWebsiteAdminAccount">
            <Plus :size="15" aria-hidden="true" /> 新增账号
          </button>
        </div>
        <p v-if="loading" class="product-admin-list-empty">正在读取账号…</p>
        <button
          v-for="account in accounts"
          :key="account.id"
          :class="['product-admin-account-list-item', { 'is-selected': selectedAccountId === account.id && !isCreatingAccount }]"
          type="button"
          @click="selectCompanyWebsiteAdminAccount(account)"
        >
          <span class="product-admin-account-avatar"><UserRound :size="17" aria-hidden="true" /></span>
          <span class="product-admin-account-list-item__copy">
            <strong>{{ account.username }}<em v-if="account.id === currentAccount.id">当前账号</em></strong>
            <small>{{ account.role === 'owner' ? '系统负责人' : '内容管理员' }} · {{ account.status === 'active' ? '可登录' : '已停用' }}</small>
          </span>
          <span :class="['product-admin-account-status', { 'is-disabled': account.status === 'disabled' }]" aria-hidden="true" />
        </button>
        <p v-if="!loading && !accountListError && !accounts.length" class="product-admin-list-empty">还没有后台账号。</p>
      </aside>

      <form
        v-if="selectedAccount || isCreatingAccount"
        class="product-admin-account-editor"
        @submit.prevent="saveCompanyWebsiteAdminAccount"
      >
        <div class="product-admin-editor__heading">
          <div>
            <span class="product-admin-kicker">ADMINISTRATOR ACCOUNT</span>
            <h3>{{ isCreatingAccount ? '创建后台账号' : '账号设置' }}</h3>
          </div>
          <span v-if="selectedAccountIsCurrent" class="product-admin-owner-label">当前账号</span>
          <button
            v-else-if="selectedAccount"
            class="product-admin-danger-button"
            type="button"
            :disabled="saving"
            @click="deleteCompanyWebsiteAdminAccount"
          >
            <Trash2 :size="15" aria-hidden="true" /> 删除账号
          </button>
        </div>
        <div class="product-admin-form-grid">
          <label class="product-admin-field">
            <span>登录账号</span>
            <input v-model="accountForm.username" autocomplete="username" minlength="3" maxlength="64" :readonly="selectedAccountIsCurrent" required>
            <small>3 至 64 位英文字母、数字、点、横线或下划线。</small>
          </label>
          <label v-if="isCreatingAccount" class="product-admin-field">
            <span>初始密码</span>
            <input v-model="accountForm.password" type="password" autocomplete="new-password" minlength="12" maxlength="128" required>
            <small>至少 12 位。新成员登录后可以自行修改。</small>
          </label>
          <label v-else-if="!selectedAccountIsCurrent" class="product-admin-field">
            <span>重置密码</span>
            <input v-model="accountForm.password" type="password" autocomplete="new-password" minlength="12" maxlength="128" placeholder="留空表示不修改密码">
            <small>重置后，该账号在其他设备上的登录会失效。</small>
          </label>
          <p v-else class="product-admin-account-role-note">当前账号请使用上方“修改我的密码”功能验证当前密码后再更新。</p>
          <label class="product-admin-field">
            <span>角色</span>
            <select v-model="accountForm.role" :disabled="selectedAccountIsCurrent">
              <option value="admin">内容管理员</option>
              <option value="owner">系统负责人</option>
            </select>
          </label>
          <label class="product-admin-field">
            <span>账号状态</span>
            <select v-model="accountForm.status" :disabled="selectedAccountIsCurrent">
              <option value="active">可登录</option>
              <option value="disabled">停用</option>
            </select>
          </label>
          <p class="product-admin-account-role-note">
            {{ accountForm.role === 'owner' ? '系统负责人可以新增账号、重置密码和停用账号。' : '内容管理员可以编辑产品并修改自己的密码。' }}
          </p>
        </div>
        <div v-if="!selectedAccountIsCurrent" class="product-admin-editor__footer">
          <span>至少保留一个可登录的系统负责人。</span>
          <button class="product-admin-primary-button" type="submit" :disabled="saving">
            <Save :size="16" aria-hidden="true" /> {{ saving ? '正在保存…' : '保存账号' }}
          </button>
        </div>
      </form>
      <div v-else class="product-admin-empty-editor">
        <UserRound :size="28" aria-hidden="true" />
        <h2>选择或新增后台账号</h2>
        <p>创建内容管理员，或调整其他负责人的账号状态。</p>
      </div>
    </div>

    <p v-else class="product-admin-account-permission-note">
      <ShieldCheck :size="17" aria-hidden="true" />
      账号新增、停用和密码重置由系统负责人管理。
    </p>
  </section>
</template>
