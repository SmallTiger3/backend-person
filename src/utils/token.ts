import { randomBytes, createHash } from "node:crypto";

const TOKEN_BYTES = 32; // 256 bits,生成 64 字符 hex token

/**
 * 生成不透明会话 token(返回给客户端)及其 SHA-256 哈希(存入 user_sessions.token_hash)。
 *
 * 设计:
 * - token 是随机 32 字节的 hex 字符串(64 字符),客户端持有。
 * - tokenHash 是 token 的 SHA-256 哈希(64 字符 hex),存入数据库。
 * - 数据库泄露时攻击者无法反推原始 token,需要客户端提供的 token 才能验证。
 */
export function generateSessionToken(): { token: string; tokenHash: string } {
  const token = randomBytes(TOKEN_BYTES).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  return { token, tokenHash };
}

/**
 * 计算客户端提供的 token 的哈希,用于数据库查询。
 */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
