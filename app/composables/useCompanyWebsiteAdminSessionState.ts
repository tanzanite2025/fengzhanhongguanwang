export interface CurrentCompanyWebsiteAdminAccount {
  id: string;
  username: string;
  role: 'owner' | 'admin';
}

export function useCompanyWebsiteAdminSessionState() {
  return {
    authenticated: useState('company-website-admin-authenticated', () => false),
    adminConfigured: useState('company-website-admin-configured', () => true),
    currentAdminAccount: useState<CurrentCompanyWebsiteAdminAccount | undefined>(
      'company-website-admin-current-account',
      () => undefined,
    ),
    loginUsername: useState('company-website-admin-login-username', () => ''),
    loginStatusMessage: useState('company-website-admin-login-status', () => ''),
  };
}
