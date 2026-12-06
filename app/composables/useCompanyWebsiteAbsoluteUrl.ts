export function useCompanyWebsiteAbsoluteUrl(): (path: string) => string {
  const runtimeConfig = useRuntimeConfig();
  const requestOrigin = useRequestURL().origin;
  const siteOrigin = String(runtimeConfig.public.siteOrigin || requestOrigin);

  return (path) => new URL(path, siteOrigin).toString();
}
