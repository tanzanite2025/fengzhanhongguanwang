<script setup lang="ts">
import CompanyWebsiteAdminAccountManagement from '~/components/CompanyWebsiteAdminAccountManagement.vue';
import type { CurrentCompanyWebsiteAdminAccount } from '~/composables/useCompanyWebsiteAdminSessionState';

definePageMeta({ layout: 'company-website-admin' });

const {
  authenticated,
  currentAdminAccount,
  loginUsername,
  loginStatusMessage,
} = useCompanyWebsiteAdminSessionState();

function returnToCompanyWebsiteAdminLoginAfterPasswordChange(): void {
  loginUsername.value = currentAdminAccount.value?.username || loginUsername.value;
  authenticated.value = false;
  currentAdminAccount.value = undefined;
  loginStatusMessage.value = '密码已修改，请使用新密码重新登录。';
}

const accountForManagement = computed(() => currentAdminAccount.value as CurrentCompanyWebsiteAdminAccount | undefined);
</script>

<template>
  <CompanyWebsiteAdminAccountManagement
    v-if="accountForManagement"
    :current-account="accountForManagement"
    @password-changed="returnToCompanyWebsiteAdminLoginAfterPasswordChange"
  />
</template>
