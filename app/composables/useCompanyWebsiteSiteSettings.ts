import type { CompanyWebsiteSiteSettings } from '~/types/company-product-catalog';

const EMPTY_SETTINGS: CompanyWebsiteSiteSettings = {
  phone: '',
  email: '',
  wechatId: '',
  wechatQrImage: '',
  whatsappUrl: '',
  facebookUrl: '',
  instagramUrl: '',
  youtubeUrl: '',
  linkedinUrl: '',
  updatedAt: '',
};

export function useCompanyWebsiteSiteSettings() {
  const { data } = useAsyncData(
    'company-website-public-site-settings',
    () => $fetch<{ settings: CompanyWebsiteSiteSettings }>('/api/public/settings'),
    { default: () => ({ settings: EMPTY_SETTINGS }) },
  );

  const settings = computed(() => data.value?.settings || EMPTY_SETTINGS);
  const activeContactModal = useState<'wechat' | 'phone' | 'inquiry' | null>('company-website-contact-modal', () => null);
  const inquiryProductInterest = useState<string>('company-website-inquiry-product', () => '');

  function openWechatModal(): void {
    activeContactModal.value = 'wechat';
  }

  function openPhoneModal(): void {
    activeContactModal.value = 'phone';
  }

  function openInquiryModal(productInterest?: string): void {
    inquiryProductInterest.value = (productInterest || '').trim();
    activeContactModal.value = 'inquiry';
  }

  function closeContactModal(): void {
    activeContactModal.value = null;
  }

  return {
    settings,
    activeContactModal,
    inquiryProductInterest,
    openWechatModal,
    openPhoneModal,
    openInquiryModal,
    closeContactModal,
  };
}
