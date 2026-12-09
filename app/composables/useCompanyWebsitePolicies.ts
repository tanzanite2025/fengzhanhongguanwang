import type {
  CompanyProductLocale,
  CompanyWebsitePublicPolicy,
  CompanyWebsitePublicPolicyPayload,
} from '~/types/company-product-catalog';

export function useCompanyWebsitePolicies(locale: MaybeRefOrGetter<CompanyProductLocale>) {
  const currentLocale = computed(() => toValue(locale));

  const { data } = useAsyncData(
    () => `company-website-public-policies-${currentLocale.value}`,
    () => $fetch<CompanyWebsitePublicPolicyPayload>('/api/public/policies', {
      query: { locale: currentLocale.value },
    }),
    {
      default: () => ({
        locale: currentLocale.value,
        policies: [] as CompanyWebsitePublicPolicy[],
      }),
      watch: [currentLocale],
    },
  );

  const policies = computed(() => data.value?.policies || []);

  return {
    policies,
  };
}
