import type Koa from "koa";
import { getUserBySession, type UserDto } from "../services/auth-service.js";
import { createHttpError } from "../utils/http-error.js";

// 扩展 Koa Context 的 state,让 TypeScript 知道 ctx.state.user 的类型
declare module "koa" {
  interface DefaultState {
    user?: UserDto;
  }
}

/**
 * 可选认证中间件:从 Authorization: Bearer <token> 解析 token,
 * 校验会话并将用户信息挂到 ctx.state.user。
 * 如果 token 无效/过期,不抛错,只是不设置 ctx.state.user。
 */
export async function optionalAuth(ctx: Koa.Context, next: Koa.Next) {
  const authHeader = ctx.headers.authorization;

  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) {
      const user = await getUserBySession(token);
      if (user) {
        ctx.state.user = user;
      }
    }
  }

  await next();
}

/**
 * 必须认证中间件:要求 ctx.state.user 存在,否则抛 401。
 * 需要在 optionalAuth 之后使用。
 */
export async function requireAuth(ctx: Koa.Context, next: Koa.Next) {
  if (!ctx.state.user) {
    throw createHttpError(401, "authentication required");
  }

  await next();
}
