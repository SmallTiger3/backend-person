import Router from "@koa/router";
import * as authService from "../services/auth-service.js";
import { requireAuth } from "../middleware/auth.js";
import {
  requireString,
  optionalString,
  assertEmail,
  assertPasswordStrength,
} from "../utils/validation.js";

export const authRouter = new Router({
  prefix: "/auth",
});

type BodyRequest = {
  body?: unknown;
};

type RegisterBody = {
  username?: unknown;
  email?: unknown;
  password?: unknown;
  avatarUrl?: unknown;
};

type LoginBody = {
  username?: unknown;
  password?: unknown;
};

/**
 * POST /auth/register
 * 注册新用户
 *
 * Body:
 * - username: string (必填,3-50 字符)
 * - email: string (可选,需符合邮箱格式)
 * - password: string (必填,8-128 字符)
 * - avatarUrl: string (可选)
 *
 * Response 201:
 * {
 *   user: { id, username, email, ... },
 *   token: "...",
 *   session: { id, expiresAt, ... }
 * }
 */
authRouter.post("/register", async (ctx) => {
  const body = (ctx.request as typeof ctx.request & BodyRequest).body as
    | RegisterBody
    | undefined;

  const username = requireString(body?.username, "username");
  const password = requireString(body?.password, "password");
  const email = optionalString(body?.email, "email");
  const avatarUrl = optionalString(body?.avatarUrl, "avatarUrl");

  // 校验 username 长度
  if (username.length < 3 || username.length > 50) {
    ctx.throw(400, "username must be between 3 and 50 characters");
  }

  // 校验 email 格式
  if (email) {
    assertEmail(email);
  }

  // 校验密码强度
  assertPasswordStrength(password);

  const result = await authService.register({
    username,
    email,
    password,
    avatarUrl,
    ipAddress: ctx.ip,
    userAgent: ctx.headers["user-agent"],
  });

  ctx.status = 201;
  ctx.body = result;
});

/**
 * POST /auth/login
 * 用户登录
 *
 * Body:
 * - username: string (必填)
 * - password: string (必填)
 *
 * Response 200:
 * {
 *   user: { id, username, email, ... },
 *   token: "...",
 *   session: { id, expiresAt, ... }
 * }
 */
authRouter.post("/login", async (ctx) => {
  const body = (ctx.request as typeof ctx.request & BodyRequest).body as
    | LoginBody
    | undefined;

  const username = requireString(body?.username, "username");
  const password = requireString(body?.password, "password");

  const result = await authService.login({
    username,
    password,
    ipAddress: ctx.ip,
    userAgent: ctx.headers["user-agent"],
  });

  ctx.body = result;
});

/**
 * POST /auth/logout
 * 登出(撤销当前会话)
 *
 * Headers:
 * - Authorization: Bearer <token>
 *
 * Response 204: (无内容)
 */
authRouter.post("/logout", requireAuth, async (ctx) => {
  const authHeader = ctx.headers.authorization;
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    ctx.throw(401, "authentication required");
  }

  await authService.logout(token);

  ctx.status = 204;
});

/**
 * GET /auth/me
 * 获取当前登录用户信息
 *
 * Headers:
 * - Authorization: Bearer <token>
 *
 * Response 200:
 * {
 *   user: { id, username, email, ... }
 * }
 */
authRouter.get("/me", requireAuth, async (ctx) => {
  ctx.body = {
    user: ctx.state.user,
  };
});
