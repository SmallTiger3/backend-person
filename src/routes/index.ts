import Router from "@koa/router";
import { livekitRouter } from "./livekit.js";
import { authRouter } from "./auth.js";

export const router = new Router();

router.get("/health", (ctx) => {
  ctx.body = {
    status: "ok",
    uptime: process.uptime()
  };
});

router.get("/", (ctx) => {
  ctx.body = {
    name: "backend-person",
    message: "Koa service is running"
  };
});

router.use(authRouter.routes());
router.use(authRouter.allowedMethods());
router.use(livekitRouter.routes());
router.use(livekitRouter.allowedMethods());
