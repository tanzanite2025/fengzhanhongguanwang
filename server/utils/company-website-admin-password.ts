import { randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';

const companyWebsiteAdminPasswordHashAlgorithm = 'scrypt';
const companyWebsiteAdminPasswordHashCost = 16384;
const companyWebsiteAdminPasswordBlockSize = 8;
const companyWebsiteAdminPasswordParallelization = 1;
const companyWebsiteAdminPasswordSaltBytes = 16;
const companyWebsiteAdminPasswordKeyBytes = 64;
const companyWebsiteAdminPasswordMaximumMemoryBytes = 64 * 1024 * 1024;
const companyWebsiteAdminPasswordMinimumLength = 12;
const companyWebsiteAdminPasswordMaximumLength = 128;

export function validateCompanyWebsiteAdminPassword(password: unknown): string {
  if (typeof password !== 'string'
    || password.length < companyWebsiteAdminPasswordMinimumLength
    || password.length > companyWebsiteAdminPasswordMaximumLength) {
    throw createError({
      statusCode: 400,
      statusMessage: '密码长度必须在 12 到 128 个字符之间',
    });
  }
  return password;
}

function serializeCompanyWebsiteAdminPasswordHash(salt: Buffer, derivedKey: Buffer): string {
  return [
    companyWebsiteAdminPasswordHashAlgorithm,
    companyWebsiteAdminPasswordHashCost,
    companyWebsiteAdminPasswordBlockSize,
    companyWebsiteAdminPasswordParallelization,
    salt.toString('hex'),
    derivedKey.toString('hex'),
  ].join('$');
}

export function hashInitialCompanyWebsiteAdminPassword(password: string): string {
  const salt = randomBytes(companyWebsiteAdminPasswordSaltBytes);
  const derivedKey = scryptSync(password, salt, companyWebsiteAdminPasswordKeyBytes, {
    N: companyWebsiteAdminPasswordHashCost,
    r: companyWebsiteAdminPasswordBlockSize,
    p: companyWebsiteAdminPasswordParallelization,
    maxmem: companyWebsiteAdminPasswordMaximumMemoryBytes,
  });
  return serializeCompanyWebsiteAdminPasswordHash(salt, derivedKey);
}

export async function hashCompanyWebsiteAdminPassword(password: string): Promise<string> {
  const salt = randomBytes(companyWebsiteAdminPasswordSaltBytes);
  const derivedKey = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, companyWebsiteAdminPasswordKeyBytes, {
      N: companyWebsiteAdminPasswordHashCost,
      r: companyWebsiteAdminPasswordBlockSize,
      p: companyWebsiteAdminPasswordParallelization,
      maxmem: companyWebsiteAdminPasswordMaximumMemoryBytes,
    }, (error, result) => {
      if (error) reject(error);
      else resolve(result);
    });
  });
  return serializeCompanyWebsiteAdminPasswordHash(salt, derivedKey);
}

export async function verifyCompanyWebsiteAdminPassword(
  password: string,
  storedPasswordHash: string,
): Promise<boolean> {
  const [algorithm, costText, blockSizeText, parallelizationText, saltHex, expectedKeyHex] =
    storedPasswordHash.split('$');
  if (algorithm !== companyWebsiteAdminPasswordHashAlgorithm
    || Number(costText) !== companyWebsiteAdminPasswordHashCost
    || Number(blockSizeText) !== companyWebsiteAdminPasswordBlockSize
    || Number(parallelizationText) !== companyWebsiteAdminPasswordParallelization
    || !/^[a-f0-9]{32}$/i.test(saltHex || '')
    || !/^[a-f0-9]{128}$/i.test(expectedKeyHex || '')) {
    return false;
  }

  const expectedKey = Buffer.from(expectedKeyHex!, 'hex');
  const providedKey = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, Buffer.from(saltHex!, 'hex'), companyWebsiteAdminPasswordKeyBytes, {
      N: companyWebsiteAdminPasswordHashCost,
      r: companyWebsiteAdminPasswordBlockSize,
      p: companyWebsiteAdminPasswordParallelization,
      maxmem: companyWebsiteAdminPasswordMaximumMemoryBytes,
    }, (error, result) => {
      if (error) reject(error);
      else resolve(result);
    });
  });

  return timingSafeEqual(providedKey, expectedKey);
}

export const companyWebsiteAdminDummyPasswordHash =
  'scrypt$16384$8$1$00000000000000000000000000000000$'
  + '0000000000000000000000000000000000000000000000000000000000000000'
  + '0000000000000000000000000000000000000000000000000000000000000000';
