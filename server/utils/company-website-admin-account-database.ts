import { randomUUID } from 'node:crypto';
import type Database from 'better-sqlite3';
import type { CompanyWebsiteAdminAccount } from '~/types/company-product-catalog';
import { hashInitialCompanyWebsiteAdminPassword } from './company-website-admin-password';

interface CompanyWebsiteAdminAccountDatabaseRow {
  id: string;
  username: string;
  password_hash: string;
  role: 'owner' | 'admin';
  status: 'active' | 'disabled';
  session_version: number;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}

export interface CompanyWebsiteAdminAuthenticatedAccount {
  id: string;
  username: string;
  passwordHash: string;
  role: 'owner' | 'admin';
  status: 'active' | 'disabled';
  sessionVersion: number;
}

export interface CompanyWebsiteAdminAccountChanges {
  username?: string;
  passwordHash?: string;
  role?: 'owner' | 'admin';
  status?: 'active' | 'disabled';
}

function mapCompanyWebsiteAdminAccount(
  row: CompanyWebsiteAdminAccountDatabaseRow,
): CompanyWebsiteAdminAccount {
  return {
    id: row.id,
    username: row.username,
    role: row.role,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastLoginAt: row.last_login_at || '',
  };
}

function mapCompanyWebsiteAdminAuthenticatedAccount(
  row: CompanyWebsiteAdminAccountDatabaseRow,
): CompanyWebsiteAdminAuthenticatedAccount {
  return {
    id: row.id,
    username: row.username,
    passwordHash: row.password_hash,
    role: row.role,
    status: row.status,
    sessionVersion: row.session_version,
  };
}

export function ensureCompanyWebsiteAdminOwnerAccount(
  database: Database.Database,
  configuredUsername: string,
  configuredPassword: string,
): void {
  const existingAccounts = database.prepare('SELECT COUNT(*) AS count FROM admin_users').get() as { count: number };
  if (existingAccounts.count > 0 || !configuredUsername.trim() || !configuredPassword) return;

  const now = new Date().toISOString();
  database.prepare(
    "INSERT INTO admin_users (id, username, password_hash, role, status, session_version, created_at, updated_at, last_login_at) VALUES (?, ?, ?, 'owner', 'active', 1, ?, ?, NULL)",
  ).run(
    randomUUID(),
    configuredUsername.trim(),
    hashInitialCompanyWebsiteAdminPassword(configuredPassword),
    now,
    now,
  );
}

export function findCompanyWebsiteAdminAccountByUsername(
  database: Database.Database,
  username: string,
): CompanyWebsiteAdminAuthenticatedAccount | undefined {
  const row = database.prepare(
    'SELECT id, username, password_hash, role, status, session_version, created_at, updated_at, last_login_at FROM admin_users WHERE username = ? COLLATE NOCASE',
  ).get(username.trim()) as CompanyWebsiteAdminAccountDatabaseRow | undefined;
  return row ? mapCompanyWebsiteAdminAuthenticatedAccount(row) : undefined;
}

export function getCompanyWebsiteAdminAccountById(
  database: Database.Database,
  accountId: string,
): CompanyWebsiteAdminAuthenticatedAccount | undefined {
  const row = database.prepare(
    'SELECT id, username, password_hash, role, status, session_version, created_at, updated_at, last_login_at FROM admin_users WHERE id = ?',
  ).get(accountId) as CompanyWebsiteAdminAccountDatabaseRow | undefined;
  return row ? mapCompanyWebsiteAdminAuthenticatedAccount(row) : undefined;
}

export function listCompanyWebsiteAdminAccounts(database: Database.Database): CompanyWebsiteAdminAccount[] {
  const rows = database.prepare(
    "SELECT id, username, password_hash, role, status, session_version, created_at, updated_at, last_login_at FROM admin_users ORDER BY CASE role WHEN 'owner' THEN 0 ELSE 1 END, username COLLATE NOCASE",
  ).all() as CompanyWebsiteAdminAccountDatabaseRow[];
  return rows.map(mapCompanyWebsiteAdminAccount);
}

export function countActiveCompanyWebsiteAdminOwners(database: Database.Database): number {
  const result = database.prepare(
    "SELECT COUNT(*) AS count FROM admin_users WHERE role = 'owner' AND status = 'active'",
  ).get() as { count: number };
  return result.count;
}

export function countCompanyWebsiteAdminAccounts(database: Database.Database): number {
  const result = database.prepare('SELECT COUNT(*) AS count FROM admin_users').get() as { count: number };
  return result.count;
}

export function createCompanyWebsiteAdminAccount(
  database: Database.Database,
  values: {
    username: string;
    passwordHash: string;
    role: 'owner' | 'admin';
  },
): string {
  const now = new Date().toISOString();
  const accountId = randomUUID();
  database.prepare(
    "INSERT INTO admin_users (id, username, password_hash, role, status, session_version, created_at, updated_at, last_login_at) VALUES (@id, @username, @passwordHash, @role, 'active', 1, @now, @now, NULL)",
  ).run({ ...values, id: accountId, now });
  return accountId;
}

export function updateCompanyWebsiteAdminAccount(
  database: Database.Database,
  accountId: string,
  changes: CompanyWebsiteAdminAccountChanges,
): CompanyWebsiteAdminAuthenticatedAccount | undefined {
  const currentAccount = getCompanyWebsiteAdminAccountById(database, accountId);
  if (!currentAccount) return undefined;

  const updatedAt = new Date().toISOString();
  const shouldRevokeSessions = Boolean(changes.passwordHash)
    || (changes.role !== undefined && changes.role !== currentAccount.role)
    || (changes.status !== undefined && changes.status !== currentAccount.status);

  database.prepare(
    'UPDATE admin_users SET username = COALESCE(@username, username), password_hash = COALESCE(@passwordHash, password_hash), role = COALESCE(@role, role), status = COALESCE(@status, status), session_version = session_version + @sessionVersionIncrement, updated_at = @updatedAt WHERE id = @id',
  ).run({
    id: accountId,
    username: changes.username,
    passwordHash: changes.passwordHash,
    role: changes.role,
    status: changes.status,
    sessionVersionIncrement: shouldRevokeSessions ? 1 : 0,
    updatedAt,
  });

  return getCompanyWebsiteAdminAccountById(database, accountId);
}

export function deleteCompanyWebsiteAdminAccount(database: Database.Database, accountId: string): void {
  database.prepare('DELETE FROM admin_users WHERE id = ?').run(accountId);
}

export function updateCompanyWebsiteAdminLoginTimestamp(
  database: Database.Database,
  accountId: string,
): void {
  const now = new Date().toISOString();
  database.prepare(
    "UPDATE admin_users SET last_login_at = ?, updated_at = ? WHERE id = ? AND status = 'active'",
  ).run(now, now, accountId);
}
