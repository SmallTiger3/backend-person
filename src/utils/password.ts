import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

const SCHEME = "scrypt";
const SALT_BYTES = 16;
const KEY_LENGTH = 64;

/**
 * 用 scrypt 哈希密码,返回 `scrypt$<salt-hex>$<hash-hex>` 格式的字符串。
 * 长度约 166 字符,适配 users.password_hash 的 varchar(255)。
 * 使用 Node 内置 crypto,无需额外原生依赖。
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES).toString("hex");
  const derivedKey = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  return `${SCHEME}$${salt}$${derivedKey.toString("hex")}`;
}

/**
 * 校验明文密码与已存储的哈希是否匹配。使用 timingSafeEqual 防时序攻击。
 */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, hash] = stored.split("$");

  if (scheme !== SCHEME || !salt || !hash) {
    return false;
  }

  const derivedKey = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  const storedKey = Buffer.from(hash, "hex");

  if (storedKey.length !== derivedKey.length) {
    return false;
  }

  return timingSafeEqual(storedKey, derivedKey);
}
