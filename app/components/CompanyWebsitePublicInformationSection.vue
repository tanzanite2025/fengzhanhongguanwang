<script setup lang="ts">
import { ArrowRight, ArrowUpRight, MapPin, MessageSquarePlus, Phone, QrCode } from '@lucide/vue';
import type { CompanyWebsiteCopy } from '~/data/company-showcase-copy';
import type { CompanyWebsitePublicInformationPage } from '#shared/company-website-public-route-paths';

const props = defineProps<{
  content: CompanyWebsiteCopy;
  section: CompanyWebsitePublicInformationPage;
  standalone?: boolean;
}>();

const headingLevel = computed(() => props.standalone ? 'h1' : 'h2');
const mapHref = computed(() => 'https://www.openstreetmap.org/search?query=' + encodeURIComponent(props.content.contact.mapQuery));
const { settings, openWechatModal, openInquiryModal } = useCompanyWebsiteSiteSettings();
const isEnglish = computed(() => props.content.htmlLanguage === 'en');
const hasWechat = computed(() => Boolean(settings.value.wechatQrImage || settings.value.wechatId));
</script>

<template>
  <section v-if="section === 'company'" class="company-intro section-space" id="company">
    <div class="content-width company-intro__layout">
      <div class="company-intro__copy">
        <p class="section-eyebrow"><span>01</span>{{ content.company.eyebrow }}</p>
        <component :is="headingLevel">{{ content.company.title }}</component>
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

  <section v-if="section === 'company'" class="metric-band" :aria-label="content.company.eyebrow">
    <div class="content-width metric-grid">
      <div v-for="metric in content.metrics" :key="metric.label" class="metric-item">
        <p class="metric-item__value">{{ metric.value }}</p>
        <p class="metric-item__label">{{ metric.label }}</p>
      </div>
    </div>
  </section>
  <section v-if="section === 'manufacturing'" class="manufacturing-section section-space" id="manufacturing">
    <div class="content-width">
      <div class="section-heading section-heading--wide manufacturing-heading">
        <div>
          <p class="section-eyebrow"><span>03</span>{{ content.manufacturing.eyebrow }}</p>
          <component :is="headingLevel">{{ content.manufacturing.title }}</component>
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
          <component :is="standalone ? 'h2' : 'h3'" class="manufacturing-detail__title">{{ content.manufacturing.qualityTitle }}</component>
          <p class="body-copy">{{ content.manufacturing.qualityDescription }}</p>
          <ol class="feature-list">
            <li v-for="feature in content.manufacturing.features" :key="feature.number">
              <span class="feature-list__number">{{ feature.number }}</span>
              <div>
                <component :is="standalone ? 'h3' : 'h4'" class="feature-list__title">{{ feature.title }}</component>
                <p>{{ feature.description }}</p>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </div>
  </section>

  <section v-if="section === 'customization'" class="customization-section section-space" id="customization">
    <div class="content-width">
      <div class="customization-layout">
        <div class="customization-copy">
          <p class="section-eyebrow"><span>04</span>{{ content.customization.eyebrow }}</p>
          <component :is="headingLevel">{{ content.customization.title }}</component>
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

  <section v-if="section === 'contact'" class="contact-section" id="contact">
    <div class="content-width contact-section__layout">
      <div class="contact-section__copy">
        <p class="section-eyebrow section-eyebrow--light"><span>05</span>{{ content.contact.eyebrow }}</p>
        <component :is="headingLevel">{{ content.contact.title }}</component>
        <p>{{ content.contact.description }}</p>
      </div>
      <div class="contact-details">
        <p class="contact-details__company">{{ content.contact.companyName }}</p>
        <p class="contact-details__label">{{ content.contact.addressLabel }}</p>
        <address>{{ content.contact.address }}</address>
        <div v-if="settings.phone || hasWechat" class="contact-details__channels">
          <a v-if="settings.phone" :href="`tel:${settings.phone.replace(/[^\d+]/g, '')}`">
            <Phone :size="15" aria-hidden="true" />
            <span>{{ settings.phone }}</span>
          </a>
          <button v-if="hasWechat" type="button" @click="openWechatModal">
            <QrCode :size="15" aria-hidden="true" />
            <span>{{ isEnglish ? 'WeChat QR Code' : '微信扫码联系' }}</span>
          </button>
          <button type="button" class="contact-details__inquiry-btn" @click="openInquiryModal()">
            <MessageSquarePlus :size="15" aria-hidden="true" />
            <span>{{ isEnglish ? 'Send an Inquiry' : '在线填写合作意向' }}</span>
          </button>
        </div>
        <div v-else class="contact-details__channels">
          <button type="button" class="contact-details__inquiry-btn" @click="openInquiryModal()">
            <MessageSquarePlus :size="15" aria-hidden="true" />
            <span>{{ isEnglish ? 'Send an Inquiry' : '在线填写合作意向' }}</span>
          </button>
        </div>
        <a :href="mapHref" target="_blank" rel="noreferrer">
          <MapPin :size="17" :stroke-width="1.8" aria-hidden="true" />
          {{ content.contact.mapLabel }}
          <ArrowUpRight :size="16" :stroke-width="1.8" aria-hidden="true" />
        </a>
      </div>
    </div>
  </section>
</template>
