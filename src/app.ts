import Koa from "koa";
import bodyParser from "koa-bodyparser";
import { errorHandler } from "./middleware/error-handler.js";
import { optionalAuth } from "./middleware/auth.js";
import { router } from "./routes/index.js";

export function createApp() {
  const app = new Koa();

  app.use(errorHandler);
  app.use(bodyParser());
  app.use(optionalAuth);
  app.use(router.routes());
  app.use(router.allowedMethods());

  return app;
}
