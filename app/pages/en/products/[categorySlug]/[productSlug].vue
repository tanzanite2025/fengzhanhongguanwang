<script setup lang="ts">
import CompanyProductDetailPage from '~/components/CompanyProductDetailPage.vue';

const route = useRoute();
</script>

<template>
  <CompanyProductDetailPage
    locale="en"
    :category-slug="String(route.params.categorySlug)"
    :product-slug="String(route.params.productSlug)"
  />
</template>
