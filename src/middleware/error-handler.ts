import type Koa from "koa";

export async function errorHandler(ctx: Koa.Context, next: Koa.Next) {
  try {
    await next();
  } catch (error) {
    const status = error instanceof Error && "status" in error
      ? Number(error.status)
      : 500;

    ctx.status = Number.isInteger(status) && status >= 400 ? status : 500;
    ctx.body = {
      message: ctx.status === 500 ? "Internal Server Error" : (error as Error).message
    };

    ctx.app.emit("error", error, ctx);
  }
}
