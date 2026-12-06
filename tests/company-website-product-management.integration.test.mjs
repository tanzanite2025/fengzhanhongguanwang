import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const projectEnvironmentFile = fileURLToPath(new URL('../.env', import.meta.url));
const projectEnvironmentText = await readFile(projectEnvironmentFile, 'utf8').catch(() => '');
const projectEnvironment = Object.fromEntries(
  projectEnvironmentText
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const separatorIndex = line.indexOf('=');
      return [line.slice(0, separatorIndex), line.slice(separatorIndex + 1)];
    }),
);
const websitePort = process.env.FENGZHANHONG_WEBSITE_PORT
  || projectEnvironment.FENGZHANHONG_WEBSITE_PORT
  || '8088';
const websiteBaseUrl = new URL(process.env.WEBSITE_TEST_BASE_URL || 'http://localhost:' + websitePort);
const websiteOrigin = websiteBaseUrl.origin;
const administratorUsername = process.env.NUXT_ADMIN_USERNAME || projectEnvironment.NUXT_ADMIN_USERNAME;
const administratorPassword = process.env.NUXT_ADMIN_PASSWORD || projectEnvironment.NUXT_ADMIN_PASSWORD;
const testSlugSuffix = randomUUID().replaceAll('-', '');
const testCategorySlug = 'integration-category-' + testSlugSuffix;
const testProductSlug = 'integration-product-' + testSlugSuffix;

assert.ok(administratorUsername, 'Set NUXT_ADMIN_USERNAME in .env or the environment before running integration tests');
assert.ok(administratorPassword, 'Set NUXT_ADMIN_PASSWORD in .env or the environment before running integration tests');
assert.ok(
  ['localhost', '127.0.0.1', '::1'].includes(websiteBaseUrl.hostname),
  'Integration tests only run against a local website; set WEBSITE_TEST_BASE_URL to localhost',
);

let administratorCookie;

async function readSuccessfulJsonResponse(response) {
  const responseData = await response.json().catch(() => undefined);
  if (!response.ok) {
    throw new Error(response.status + ' ' + response.url + ': ' + JSON.stringify(responseData));
  }
  return responseData;
}

async function sendAdminCatalogMutation(payload) {
  return fetch(new URL('/api/admin/catalog', websiteBaseUrl), {
    method: 'POST',
    headers: {
      Origin: websiteOrigin,
      Cookie: administratorCookie,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
}

async function getAdminCatalog() {
  return readSuccessfulJsonResponse(await fetch(new URL('/api/admin/catalog', websiteBaseUrl), {
    headers: { Cookie: administratorCookie },
  }));
}

function runDockerComposeCommand(argumentsList) {
  return execFileSync('docker', ['compose', ...argumentsList], {
    cwd: projectRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
}

async function signInToTheWebsiteAdmin() {
  const response = await fetch(new URL('/api/admin/login', websiteBaseUrl), {
    method: 'POST',
    headers: { Origin: websiteOrigin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: administratorUsername,
      password: administratorPassword,
    }),
  });
  await readSuccessfulJsonResponse(response);
  const sessionCookie = response.headers.getSetCookie?.()[0] || response.headers.get('set-cookie') || '';
  administratorCookie = sessionCookie.split(';')[0];
  assert.ok(administratorCookie, 'The admin login response did not set a session cookie');
}

test('admin accounts support password changes, access revocation and owner safeguards', {
  timeout: 30000,
}, async (testContext) => {
  const healthResponse = await fetch(new URL('/api/health', websiteBaseUrl), {
    signal: AbortSignal.timeout(3000),
  }).catch(() => undefined);
  assert.ok(healthResponse?.ok, 'Start the company website container before running npm test');

  await signInToTheWebsiteAdmin();
  const ownerCookie = administratorCookie;
  const accountUsername = 'testadmin_' + testSlugSuffix.slice(0, 12);
  const initialPassword = 'Initial-' + randomUUID() + '!a';
  const changedByUserPassword = 'User-Changed-' + randomUUID() + '!a';
  const resetByOwnerPassword = 'Owner-Reset-' + randomUUID() + '!a';
  let accountId;

  async function loginAs(username, password) {
    return fetch(new URL('/api/admin/login', websiteBaseUrl), {
      method: 'POST',
      headers: { Origin: websiteOrigin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
  }

  async function mutateAdminAccounts(cookie, payload) {
    return fetch(new URL('/api/admin/accounts', websiteBaseUrl), {
      method: 'POST',
      headers: {
        Origin: websiteOrigin,
        Cookie: cookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  }

  testContext.after(async () => {
    if (!accountId) return;
    await mutateAdminAccounts(ownerCookie, { operation: 'delete', id: accountId }).catch(() => undefined);
  });

  const ownerAccountsResponse = await fetch(new URL('/api/admin/accounts', websiteBaseUrl), {
    headers: { Cookie: ownerCookie },
  });
  assert.equal(ownerAccountsResponse.status, 200, 'The initial owner should be allowed to manage accounts');
  const ownerAccounts = await ownerAccountsResponse.json();
  assert.equal(ownerAccounts.currentAccount.role, 'owner');
  assert.ok(ownerAccounts.accounts.some((account) => account.id === ownerAccounts.currentAccount.id));

  const createAccountResponse = await mutateAdminAccounts(ownerCookie, {
    operation: 'create',
    values: { username: accountUsername, password: initialPassword, role: 'admin' },
  });
  assert.equal(createAccountResponse.status, 200, await createAccountResponse.clone().text());
  const createdAccounts = await createAccountResponse.json();
  accountId = createdAccounts.accounts.find((account) => account.username === accountUsername)?.id;
  assert.ok(accountId, 'The owner could not create a content administrator account');

  const adminLoginResponse = await loginAs(accountUsername, initialPassword);
  assert.equal(adminLoginResponse.status, 200);
  const adminCookie = (adminLoginResponse.headers.getSetCookie?.()[0]
    || adminLoginResponse.headers.get('set-cookie')
    || '').split(';')[0];
  assert.ok(adminCookie);

  const restrictedAccountListResponse = await fetch(new URL('/api/admin/accounts', websiteBaseUrl), {
    headers: { Cookie: adminCookie },
  });
  assert.equal(restrictedAccountListResponse.status, 200);
  const restrictedAccountList = await restrictedAccountListResponse.json();
  assert.equal(restrictedAccountList.currentAccount.role, 'admin');
  assert.equal(restrictedAccountList.accounts.length, 0, 'Content administrators must not manage other accounts');

  const unauthorizedAdminChangeResponse = await mutateAdminAccounts(adminCookie, {
    operation: 'create',
    values: { username: 'unauthorized_' + testSlugSuffix, password: initialPassword },
  });
  assert.equal(unauthorizedAdminChangeResponse.status, 403);

  const changeOwnPasswordResponse = await fetch(new URL('/api/admin/password', websiteBaseUrl), {
    method: 'POST',
    headers: {
      Origin: websiteOrigin,
      Cookie: adminCookie,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      currentPassword: initialPassword,
      newPassword: changedByUserPassword,
    }),
  });
  assert.equal(changeOwnPasswordResponse.status, 200);

  const oldSessionResponse = await fetch(new URL('/api/admin/catalog', websiteBaseUrl), {
    headers: { Cookie: adminCookie },
  });
  assert.equal(oldSessionResponse.status, 401, 'Changing a password must revoke the existing session');
  assert.equal((await loginAs(accountUsername, initialPassword)).status, 401);

  const userChangedPasswordLogin = await loginAs(accountUsername, changedByUserPassword);
  assert.equal(userChangedPasswordLogin.status, 200);
  const updatedAdminCookie = (userChangedPasswordLogin.headers.getSetCookie?.()[0]
    || userChangedPasswordLogin.headers.get('set-cookie')
    || '').split(';')[0];

  const resetAccountPasswordResponse = await mutateAdminAccounts(ownerCookie, {
    operation: 'update',
    id: accountId,
    values: { password: resetByOwnerPassword },
  });
  assert.equal(resetAccountPasswordResponse.status, 200);

  const resetAdminSessionResponse = await fetch(new URL('/api/admin/catalog', websiteBaseUrl), {
    headers: { Cookie: updatedAdminCookie },
  });
  assert.equal(resetAdminSessionResponse.status, 401, 'An owner reset must revoke the account sessions');
  assert.equal((await loginAs(accountUsername, changedByUserPassword)).status, 401);
  assert.equal((await loginAs(accountUsername, resetByOwnerPassword)).status, 200);

  const disableAccountResponse = await mutateAdminAccounts(ownerCookie, {
    operation: 'update',
    id: accountId,
    values: { status: 'disabled' },
  });
  assert.equal(disableAccountResponse.status, 200);
  assert.equal((await loginAs(accountUsername, resetByOwnerPassword)).status, 401);

  const ownerDisableSelfResponse = await mutateAdminAccounts(ownerCookie, {
    operation: 'update',
    id: ownerAccounts.currentAccount.id,
    values: { status: 'disabled' },
  });
  assert.equal(ownerDisableSelfResponse.status, 409, 'The current account cannot disable itself');

  const deleteOwnerResponse = await mutateAdminAccounts(ownerCookie, {
    operation: 'delete',
    id: ownerAccounts.currentAccount.id,
  });
  assert.equal(deleteOwnerResponse.status, 409, 'The final owner account cannot be deleted');

  const reactivateAccountResponse = await mutateAdminAccounts(ownerCookie, {
    operation: 'update',
    id: accountId,
    values: { status: 'active' },
  });
  assert.equal(reactivateAccountResponse.status, 200);
  assert.equal((await loginAs(accountUsername, resetByOwnerPassword)).status, 200);

  const deleteAccountResponse = await mutateAdminAccounts(ownerCookie, {
    operation: 'delete',
    id: accountId,
  });
  assert.equal(deleteAccountResponse.status, 200);
  accountId = undefined;
  assert.equal((await loginAs(accountUsername, resetByOwnerPassword)).status, 401);
});

test('product management keeps drafts private and published pages stable and safe', {
  timeout: 30000,
}, async (testContext) => {
  const healthResponse = await fetch(new URL('/api/health', websiteBaseUrl), {
    signal: AbortSignal.timeout(3000),
  }).catch(() => undefined);
  assert.ok(healthResponse?.ok, 'Start the company website container before running npm test');

  const unauthorizedCatalogResponse = await fetch(new URL('/api/admin/catalog', websiteBaseUrl));
  assert.equal(unauthorizedCatalogResponse.status, 401, 'Admin catalog must require a session');

  const untrustedOriginLoginResponse = await fetch(new URL('/api/admin/login', websiteBaseUrl), {
    method: 'POST',
    headers: { Origin: 'https://untrusted.example', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: administratorUsername,
      password: administratorPassword,
    }),
  });
  assert.equal(
    untrustedOriginLoginResponse.status,
    403,
    'Production admin login must reject untrusted browser origins',
  );

  let automaticBackupWasRunning = false;
  try {
    automaticBackupWasRunning = Boolean(
      runDockerComposeCommand(['ps', '--status', 'running', '--quiet', 'company-website-backup']),
    );
  } catch {
    automaticBackupWasRunning = false;
  }
  if (automaticBackupWasRunning) {
    runDockerComposeCommand(['stop', 'company-website-backup']);
  }

  testContext.after(async () => {
    if (administratorCookie) {
      const catalog = await getAdminCatalog().catch(() => undefined);
      if (catalog) {
        const remainingProduct = catalog.products.find((product) => product.slug === testProductSlug);
        if (remainingProduct) {
          await readSuccessfulJsonResponse(await sendAdminCatalogMutation({
            entity: 'product',
            operation: 'delete',
            id: remainingProduct.id,
          })).catch(() => undefined);
        }

        const remainingCategory = catalog.categories.find((category) => category.slug === testCategorySlug);
        if (remainingCategory) {
          await readSuccessfulJsonResponse(await sendAdminCatalogMutation({
            entity: 'category',
            operation: 'delete',
            id: remainingCategory.id,
          })).catch(() => undefined);
        }
      }
    }

    if (automaticBackupWasRunning) {
      runDockerComposeCommand(['start', 'company-website-backup']);
    }
  });

  await signInToTheWebsiteAdmin();

  const categoryDraft = {
    slug: testCategorySlug,
    nameZh: '集成测试分类',
    nameEn: 'Integration Test Category',
    descriptionZh: '自动化测试临时分类。',
    descriptionEn: 'Temporary category for automated integration tests.',
    coverImage: '',
    sortOrder: 99999,
    status: 'draft',
  };
  const catalogAfterCategoryCreate = await readSuccessfulJsonResponse(await sendAdminCatalogMutation({
    entity: 'category',
    operation: 'create',
    values: categoryDraft,
  }));
  const categoryId = catalogAfterCategoryCreate.categories.find((category) => category.slug === testCategorySlug)?.id;
  assert.ok(categoryId, 'The draft category was not created');

  const productDraft = {
    categoryId,
    slug: testProductSlug,
    modelNumber: 'INTEGRATION-' + testSlugSuffix.slice(0, 8),
    nameZh: '集成测试碳纤维轮组',
    nameEn: 'Integration Test Carbon Wheelset',
    summaryZh: '用于测试产品后台发布流程。',
    summaryEn: 'Used to test the product publishing workflow.',
    descriptionZh: '测试产品分类、草稿状态和公开详情。',
    descriptionEn: 'Testing category assignment, draft status and public details.',
    usageZh: '',
    usageEn: '',
    customizationZh: '',
    customizationEn: '',
    specificationNoteZh: '',
    specificationNoteEn: '',
    specifications: [{ labelZh: '框高', labelEn: 'Rim depth', value: '45', unit: 'mm' }],
    images: [],
    sortOrder: 99999,
    featured: false,
    status: 'draft',
    metaTitleZh: '',
    metaTitleEn: '',
    metaDescriptionZh: '',
    metaDescriptionEn: '',
  };
  const catalogAfterProductCreate = await readSuccessfulJsonResponse(await sendAdminCatalogMutation({
    entity: 'product',
    operation: 'create',
    values: productDraft,
  }));
  const productId = catalogAfterProductCreate.products.find((product) => product.slug === testProductSlug)?.id;
  assert.ok(productId, 'The draft product was not created');

  let publicCatalog = await readSuccessfulJsonResponse(await fetch(new URL('/api/public/product-catalog', websiteBaseUrl)));
  assert.equal(
    publicCatalog.categories.some((category) => category.slug === testCategorySlug),
    false,
    'Draft categories must not appear in the public catalog',
  );
  let publicProducts = await readSuccessfulJsonResponse(await fetch(
    new URL('/api/public/products?category=' + testCategorySlug, websiteBaseUrl),
  ));
  assert.equal(publicProducts.products.length, 0, 'Draft products must not appear in the public listing');

  const categoryPublished = { ...categoryDraft, status: 'published' };
  await readSuccessfulJsonResponse(await sendAdminCatalogMutation({
    entity: 'category',
    operation: 'update',
    id: categoryId,
    values: categoryPublished,
  }));

  const productPublished = {
    ...productDraft,
    images: [{
      url: '/images/carbon-road-wheelset-production-example.webp',
      altZh: '集成测试图片',
      altEn: 'Integration test image',
    }],
    status: 'published',
  };
  await readSuccessfulJsonResponse(await sendAdminCatalogMutation({
    entity: 'product',
    operation: 'update',
    id: productId,
    values: productPublished,
  }));

  publicCatalog = await readSuccessfulJsonResponse(await fetch(new URL('/api/public/product-catalog', websiteBaseUrl)));
  assert.equal(publicCatalog.categories.some((category) => category.slug === testCategorySlug), true);
  publicProducts = await readSuccessfulJsonResponse(await fetch(
    new URL('/api/public/products?category=' + testCategorySlug, websiteBaseUrl),
  ));
  assert.equal(publicProducts.products.length, 1);
  assert.equal(publicProducts.products[0].name, productPublished.nameZh);

  const changedProductSlugResponse = await sendAdminCatalogMutation({
    entity: 'product',
    operation: 'update',
    id: productId,
    values: { ...productPublished, slug: testProductSlug + '-changed' },
  });
  assert.equal(changedProductSlugResponse.status, 409, 'Published product URL names must remain stable');

  const changedCategorySlugResponse = await sendAdminCatalogMutation({
    entity: 'category',
    operation: 'update',
    id: categoryId,
    values: { ...categoryPublished, slug: testCategorySlug + '-changed' },
  });
  assert.equal(changedCategorySlugResponse.status, 409, 'Published category URL names must remain stable');

  const injectedProductText = '</script><script id="integration-probe">alert(1)</script>';
  await readSuccessfulJsonResponse(await sendAdminCatalogMutation({
    entity: 'product',
    operation: 'update',
    id: productId,
    values: {
      ...productPublished,
      nameZh: injectedProductText,
      nameEn: injectedProductText,
      summaryZh: injectedProductText,
      summaryEn: injectedProductText,
    },
  }));

  const productPageResponse = await fetch(new URL(
    '/products/' + testCategorySlug + '/' + testProductSlug + '/',
    websiteBaseUrl,
  ));
  assert.equal(productPageResponse.status, 200);
  const productPageHtml = await productPageResponse.text();
  const jsonLdContent = productPageHtml.match(
    /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/i,
  )?.[1];
  assert.ok(jsonLdContent, 'Published product pages must contain structured product data');
  assert.equal(JSON.parse(jsonLdContent).name, injectedProductText);
  assert.equal(
    productPageHtml.includes('<script id="integration-probe">'),
    false,
    'Product text must not escape the JSON-LD script context',
  );

  await readSuccessfulJsonResponse(await sendAdminCatalogMutation({
    entity: 'product',
    operation: 'delete',
    id: productId,
  }));
  await readSuccessfulJsonResponse(await sendAdminCatalogMutation({
    entity: 'category',
    operation: 'delete',
    id: categoryId,
  }));

  const deletedProductPageResponse = await fetch(new URL(
    '/api/public/products/' + testCategorySlug + '/' + testProductSlug,
    websiteBaseUrl,
  ));
  assert.equal(deletedProductPageResponse.status, 404);
});
