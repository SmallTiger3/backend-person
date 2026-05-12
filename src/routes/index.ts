import Router from "@koa/router";
import { livekitRouter } from "./livekit.js";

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

router.use(livekitRouter.routes());
router.use(livekitRouter.allowedMethods());
