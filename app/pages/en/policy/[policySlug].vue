<script setup lang="ts">
const route = useRoute();
const policySlug = computed(() => String(route.params.policySlug || ''));
</script>

<template>
  <CompanyPolicyCenterPage locale="en" :policy-slug="policySlug" />
</template>
