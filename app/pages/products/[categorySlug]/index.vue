<script setup lang="ts">
import CompanyProductCatalogPage from '~/components/CompanyProductCatalogPage.vue';

const route = useRoute();
</script>

<template>
  <CompanyProductCatalogPage locale="zh-CN" :category-slug="String(route.params.categorySlug)" />
</template>
