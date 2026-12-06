<script setup lang="ts">
definePageMeta({ layout: false, path: '/admin' });
await navigateTo('/admin/products', { redirectCode: 302, replace: true });
</script>
