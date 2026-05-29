import { prisma } from "../db/client.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { generateSessionToken, hashToken } from "../utils/token.js";
import { createHttpError } from "../utils/http-error.js";
import type { User, UserSession } from "../generated/prisma/client.js";

/** 用户 DTO(不含 password_hash,BigInt 转 string) */
export type UserDto = {
  id: string;
  username: string;
  email: string | null;
  avatarUrl: string | null;
  status: number;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

/** 会话 DTO(BigInt 转 string) */
export type SessionDto = {
  id: string;
  userId: string;
  ipAddress: string | null;
  userAgent: string | null;
  expiresAt: Date;
  createdAt: Date;
};

/** 注册返回:用户信息 + 会话 token */
export type RegisterResult = {
  user: UserDto;
  token: string;
  session: SessionDto;
};

/** 登录返回:用户信息 + 会话 token */
export type LoginResult = RegisterResult;

const DEFAULT_SESSION_TTL_DAYS = 30;

function toUserDto(user: User): UserDto {
  return {
    id: user.id.toString(),
    username: user.username,
    email: user.email,
    avatarUrl: user.avatarUrl,
    status: user.status,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function toSessionDto(session: UserSession): SessionDto {
  return {
    id: session.id.toString(),
    userId: session.userId.toString(),
    ipAddress: session.ipAddress,
    userAgent: session.userAgent,
    expiresAt: session.expiresAt,
    createdAt: session.createdAt,
  };
}

/**
 * 注册新用户并创建会话。
 *
 * @throws 409 - username 或 email 已存在
 * @throws 500 - 数据库错误
 */
export async function register(params: {
  username: string;
  email?: string;
  password: string;
  avatarUrl?: string;
  ipAddress?: string;
  userAgent?: string;
}): Promise<RegisterResult> {
  const passwordHash = await hashPassword(params.password);

  // 检查 username 是否已存在(Prisma 唯一约束会抛 P2002,但提前检查给出更友好的错误)
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { username: params.username },
        ...(params.email ? [{ email: params.email }] : []),
      ],
    },
  });

  if (existingUser) {
    if (existingUser.username === params.username) {
      throw createHttpError(409, "username already exists");
    }
    if (params.email && existingUser.email === params.email) {
      throw createHttpError(409, "email already exists");
    }
  }

  const user = await prisma.user.create({
    data: {
      username: params.username,
      email: params.email,
      passwordHash,
      avatarUrl: params.avatarUrl,
      status: 1,
    },
  });

  const { token, tokenHash } = generateSessionToken();
  const expiresAt = new Date(Date.now() + DEFAULT_SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  const session = await prisma.userSession.create({
    data: {
      userId: user.id,
      tokenHash,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      expiresAt,
    },
  });

  return {
    user: toUserDto(user),
    token,
    session: toSessionDto(session),
  };
}

/**
 * 用户登录:校验密码,创建新会话。
 *
 * @throws 401 - 用户名不存在或密码错误
 * @throws 403 - 账户已禁用
 */
export async function login(params: {
  username: string;
  password: string;
  ipAddress?: string;
  userAgent?: string;
}): Promise<LoginResult> {
  const user = await prisma.user.findUnique({
    where: { username: params.username },
  });

  if (!user) {
    throw createHttpError(401, "invalid username or password");
  }

  const valid = await verifyPassword(params.password, user.passwordHash);
  if (!valid) {
    throw createHttpError(401, "invalid username or password");
  }

  if (user.status !== 1) {
    throw createHttpError(403, "account is disabled");
  }

  // 更新最后登录时间
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const { token, tokenHash } = generateSessionToken();
  const expiresAt = new Date(Date.now() + DEFAULT_SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  const session = await prisma.userSession.create({
    data: {
      userId: user.id,
      tokenHash,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      expiresAt,
    },
  });

  return {
    user: toUserDto({ ...user, lastLoginAt: new Date() }),
    token,
    session: toSessionDto(session),
  };
}

/**
 * 根据 token 获取用户信息(用于 auth 中间件)。
 *
 * @returns 用户信息,或 null(token 无效/过期/已撤销/用户被禁用)
 */
export async function getUserBySession(token: string): Promise<UserDto | null> {
  const tokenHash = hashToken(token);

  const session = await prisma.userSession.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!session) {
    return null;
  }

  // 检查会话是否过期或已撤销
  if (session.expiresAt < new Date() || session.revokedAt !== null) {
    return null;
  }

  // 检查用户状态
  if (session.user.status !== 1) {
    return null;
  }

  return toUserDto(session.user);
}

/**
 * 登出:撤销指定 token 的会话。
 *
 * @throws 404 - token 不存在或已撤销
 */
export async function logout(token: string): Promise<void> {
  const tokenHash = hashToken(token);

  const session = await prisma.userSession.findUnique({
    where: { tokenHash },
  });

  if (!session || session.revokedAt !== null) {
    throw createHttpError(404, "session not found or already revoked");
  }

  await prisma.userSession.update({
    where: { tokenHash },
    data: { revokedAt: new Date() },
  });
}
