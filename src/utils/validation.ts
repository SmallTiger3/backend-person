import { createHttpError } from "./http-error.js";

/** 必填字符串:去除首尾空白后非空,否则抛 400。 */
export function requireString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw createHttpError(400, `${field} is required`);
  }

  return value.trim();
}

/** 可选字符串:undefined/null/空串都视为未提供,返回 undefined。 */
export function optionalString(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== "string") {
    throw createHttpError(400, `${field} must be a string`);
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 校验邮箱格式(基础校验)。 */
export function assertEmail(value: string, field = "email"): string {
  if (!EMAIL_PATTERN.test(value)) {
    throw createHttpError(400, `${field} is not a valid email address`);
  }

  return value;
}

/** 校验密码长度区间 [min, max]。 */
export function assertPasswordStrength(password: string, min = 8, max = 128): string {
  if (password.length < min) {
    throw createHttpError(400, `password must be at least ${min} characters`);
  }

  if (password.length > max) {
    throw createHttpError(400, `password must be at most ${max} characters`);
  }

  return password;
}
