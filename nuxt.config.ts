export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  css: ['~/assets/css/company-showcase.css'],
  runtimeConfig: {
    productDatabasePath: process.env.NUXT_PRODUCT_DATABASE_PATH || '.data/company-website-products.sqlite',
    productUploadDirectory: process.env.NUXT_PRODUCT_UPLOAD_DIRECTORY || '.data/company-product-images',
    adminUsername: process.env.NUXT_ADMIN_USERNAME || (process.env.NODE_ENV === 'production' ? '' : 'admin'),
    adminPassword: process.env.NUXT_ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'change-this-local-admin-password'),
    adminSessionSecret: process.env.NUXT_ADMIN_SESSION_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'local-development-session-secret-change-this-value'),
    adminTrustedOrigin: process.env.NUXT_ADMIN_TRUSTED_ORIGIN || '',
    trustProxy: process.env.NUXT_TRUST_PROXY === 'true' || process.env.NUXT_TRUST_PROXY === '1',
    public: {
      siteOrigin: process.env.NUXT_PUBLIC_SITE_ORIGIN || '',
    },
  },
  nitro: {
    preset: 'node-server',
    externals: {
      external: ['better-sqlite3'],
    },
  },
  vite: {
    dev: {
      sourcemap: { css: process.env.NODE_ENV !== 'production' },
    },
  },
  typescript: {
    strict: true,
  },
  app: {
    head: {
      link: [
        { rel: 'icon', type: 'image/png', href: '/favicon.png?v=2' },
        { rel: 'apple-touch-icon', href: '/favicon.png?v=2' },
      ],
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#f5f6f4' },
        { name: 'color-scheme', content: 'light' },
      ],
    },
  },
  hooks: {
    'vite:extendConfig'(viteConfig) {
      if (viteConfig.css) delete viteConfig.css.devSourcemap;
    },
  },
});
