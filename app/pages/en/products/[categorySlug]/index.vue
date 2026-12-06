<script setup lang="ts">
import CompanyProductCatalogPage from '~/components/CompanyProductCatalogPage.vue';

const route = useRoute();
</script>

<template>
  <CompanyProductCatalogPage locale="en" :category-slug="String(route.params.categorySlug)" />
</template>
