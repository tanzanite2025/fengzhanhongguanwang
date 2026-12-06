<script setup lang="ts">
import { ArrowRight, ArrowUpRight, Globe2, MapPin, Menu, X } from '@lucide/vue';
import {
  getCompanyWebsiteCopy,
  type CompanyShowcaseLocale,
} from '~/data/company-showcase-copy';

const props = defineProps<{
  locale: CompanyShowcaseLocale;
}>();

const content = computed(() => getCompanyWebsiteCopy(props.locale));
const languagePath = computed(() => (props.locale === 'en' ? '/' : '/en'));
const mapHref = computed(
  () => 'https://www.openstreetmap.org/search?query=' + encodeURIComponent(content.value.contact.mapQuery),
);
const mobileNavigationOpen = ref(false);
const currentYear = new Date().getFullYear();

useSeoMeta({
  title: () => content.value.documentTitle,
  description: () => content.value.pageDescription,
  ogTitle: () => content.value.documentTitle,
  ogDescription: () => content.value.pageDescription,
  ogType: 'website',
  twitterCard: 'summary_large_image',
});

useHead(() => ({
  htmlAttrs: { lang: content.value.htmlLanguage },
}));

function closeMobileNavigation(): void {
  mobileNavigationOpen.value = false;
}
</script>

<template>
  <div class="company-website" :lang="content.htmlLanguage">
    <header class="site-header">
      <div class="site-header__inner content-width">
        <a
          class="brand-lockup"
          :href="props.locale === 'en' ? '/en' : '/'"
          :aria-label="content.documentTitle"
        >
          <img
            class="brand-lockup__mark"
            src="/images/fujian-fengzhanhong-company-wordmark.webp"
            alt=""
            width="720"
            height="159"
          >
          <span class="brand-lockup__caption">COMPOSITE MATERIALS</span>
        </a>

        <nav class="desktop-navigation" :aria-label="content.navigationLabel">
          <a
            v-for="item in content.navigation"
            :key="item.id"
            class="navigation-link"
            :href="'#' + item.id"
          >
            {{ item.label }}
          </a>
        </nav>

        <div class="header-actions">
          <NuxtLink class="language-switch" :to="languagePath" :lang="props.locale === 'en' ? 'zh-CN' : 'en'">
            <Globe2 :size="16" :stroke-width="1.7" aria-hidden="true" />
            <span>{{ content.languageSwitchLabel }}</span>
          </NuxtLink>
          <button
            class="mobile-menu-toggle"
            type="button"
            :aria-label="mobileNavigationOpen ? content.closeNavigationLabel : content.openNavigationLabel"
            :aria-expanded="mobileNavigationOpen"
            :title="mobileNavigationOpen ? content.closeNavigationLabel : content.openNavigationLabel"
            @click="mobileNavigationOpen = !mobileNavigationOpen"
          >
            <X v-if="mobileNavigationOpen" :size="22" aria-hidden="true" />
            <Menu v-else :size="22" aria-hidden="true" />
          </button>
        </div>
      </div>

      <nav
        v-if="mobileNavigationOpen"
        class="mobile-navigation"
        :aria-label="content.navigationLabel"
      >
        <a
          v-for="item in content.navigation"
          :key="item.id"
          :href="'#' + item.id"
          @click="closeMobileNavigation"
        >
          {{ item.label }}
          <ArrowUpRight :size="16" :stroke-width="1.7" aria-hidden="true" />
        </a>
      </nav>
    </header>

    <main>
      <section id="top" class="hero-section">
        <div class="hero-section__inner content-width">
          <div class="hero-copy">
            <p class="hero-copy__eyebrow">{{ content.hero.eyebrow }}</p>
            <h1>{{ content.hero.title }}</h1>
            <p class="hero-copy__offer">{{ content.hero.offer }}</p>
            <p class="hero-copy__description">{{ content.hero.description }}</p>
            <div class="hero-actions">
              <a class="button button--accent" href="#products">
                {{ content.hero.productsLabel }}
                <ArrowRight :size="17" :stroke-width="1.9" aria-hidden="true" />
              </a>
              <a class="text-link text-link--light" href="#manufacturing">
                {{ content.hero.capabilitiesLabel }}
              </a>
            </div>
          </div>
          <p class="hero-index" aria-hidden="true">FUJIAN · CHINA <span>01 / 05</span></p>
        </div>
      </section>

      <section class="company-intro section-space" id="company">
        <div class="content-width company-intro__layout">
          <div class="company-intro__copy">
            <p class="section-eyebrow"><span>01</span>{{ content.company.eyebrow }}</p>
            <h2>{{ content.company.title }}</h2>
            <p v-for="paragraph in content.company.paragraphs" :key="paragraph" class="body-copy">
              {{ paragraph }}
            </p>
            <p class="founded-label">{{ content.company.foundedLabel }}</p>
          </div>
          <figure class="factory-photo">
            <img
              :src="'/images/fujian-fengzhanhong-current-factory-photo.webp'"
              :alt="content.company.factoryImageAlt"
              width="1440"
              height="1029"
              loading="lazy"
              decoding="async"
            >
            <figcaption>{{ content.company.factoryCaption }}</figcaption>
          </figure>
        </div>
      </section>

      <section class="metric-band" :aria-label="content.company.eyebrow">
        <div class="content-width metric-grid">
          <div v-for="metric in content.metrics" :key="metric.label" class="metric-item">
            <p class="metric-item__value">{{ metric.value }}</p>
            <p class="metric-item__label">{{ metric.label }}</p>
          </div>
        </div>
      </section>

      <section class="products-section section-space" id="products">
        <div class="content-width">
          <div class="section-heading section-heading--wide">
            <div>
              <p class="section-eyebrow"><span>02</span>{{ content.productSection.eyebrow }}</p>
              <h2>{{ content.productSection.title }}</h2>
            </div>
            <p class="body-copy section-heading__description">{{ content.productSection.description }}</p>
          </div>

          <CompanyProductCatalogHighlights :locale="props.locale" />
        </div>
      </section>

      <section class="manufacturing-section section-space" id="manufacturing">
        <div class="content-width">
          <div class="section-heading section-heading--wide manufacturing-heading">
            <div>
              <p class="section-eyebrow"><span>03</span>{{ content.manufacturing.eyebrow }}</p>
              <h2>{{ content.manufacturing.title }}</h2>
            </div>
            <p class="body-copy section-heading__description">{{ content.manufacturing.description }}</p>
          </div>

          <div class="manufacturing-layout">
            <figure class="manufacturing-photo">
              <img
                src="/images/carbon-pickleball-paddle-manufacturing.webp"
                :alt="content.manufacturing.photoAlt"
                width="1200"
                height="597"
                loading="lazy"
                decoding="async"
              >
            </figure>
            <div class="manufacturing-detail">
              <p class="detail-index">FZH / QUALITY</p>
              <h3>{{ content.manufacturing.qualityTitle }}</h3>
              <p class="body-copy">{{ content.manufacturing.qualityDescription }}</p>
              <ol class="feature-list">
                <li v-for="feature in content.manufacturing.features" :key="feature.number">
                  <span class="feature-list__number">{{ feature.number }}</span>
                  <div>
                    <h4>{{ feature.title }}</h4>
                    <p>{{ feature.description }}</p>
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section class="customization-section section-space" id="customization">
        <div class="content-width">
          <div class="customization-layout">
            <div class="customization-copy">
              <p class="section-eyebrow"><span>04</span>{{ content.customization.eyebrow }}</p>
              <h2>{{ content.customization.title }}</h2>
              <p class="body-copy">{{ content.customization.description }}</p>
              <ul class="option-list">
                <li v-for="option in content.customization.supportedOptions" :key="option">
                  <span aria-hidden="true"></span>{{ option }}
                </li>
              </ul>
            </div>
            <div class="process-panel">
              <p class="process-panel__title">{{ content.customization.processTitle }}</p>
              <ol class="process-list">
                <li v-for="(step, index) in content.customization.steps" :key="step">
                  <span class="process-list__number">0{{ index + 1 }}</span>
                  <span>{{ step }}</span>
                  <ArrowRight :size="15" :stroke-width="1.7" aria-hidden="true" />
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section class="contact-section" id="contact">
        <div class="content-width contact-section__layout">
          <div class="contact-section__copy">
            <p class="section-eyebrow section-eyebrow--light"><span>05</span>{{ content.contact.eyebrow }}</p>
            <h2>{{ content.contact.title }}</h2>
            <p>{{ content.contact.description }}</p>
          </div>
          <div class="contact-details">
            <p class="contact-details__company">{{ content.contact.companyName }}</p>
            <p class="contact-details__label">{{ content.contact.addressLabel }}</p>
            <address>{{ content.contact.address }}</address>
            <a :href="mapHref" target="_blank" rel="noreferrer">
              <MapPin :size="17" :stroke-width="1.8" aria-hidden="true" />
              {{ content.contact.mapLabel }}
              <ArrowUpRight :size="16" :stroke-width="1.8" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <div class="content-width site-footer__inner">
        <div>
          <p class="site-footer__brand">{{ content.contact.companyName }}</p>
          <p>{{ content.footer.companySummary }}</p>
        </div>
        <p class="site-footer__copyright">© {{ currentYear }} {{ content.footer.copyright }}</p>
        <a class="back-to-top" href="#top" :aria-label="content.footer.backToTopLabel" :title="content.footer.backToTopLabel">
          <ArrowUpRight :size="18" :stroke-width="1.8" aria-hidden="true" />
        </a>
      </div>
    </footer>
  </div>
</template>
