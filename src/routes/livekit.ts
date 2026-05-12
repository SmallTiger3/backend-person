import Router from "@koa/router";
import { AccessToken } from "livekit-server-sdk";

type BodyRequest = {
  body?: unknown;
};

type LiveKitTokenBody = {
  roomName?: unknown;
  identity?: unknown;
  name?: unknown;
  metadata?: unknown;
  ttl?: unknown;
  canPublish?: unknown;
  canSubscribe?: unknown;
  canPublishData?: unknown;
};

export const livekitRouter = new Router({
  prefix: "/livekit"
});

livekitRouter.post("/token", async (ctx) => {
  const body = (ctx.request as typeof ctx.request & BodyRequest).body as LiveKitTokenBody | undefined;
  const roomName = parseRequiredString(body?.roomName, "roomName");
  const identity = parseRequiredString(body?.identity, "identity");
  const name = parseOptionalString(body?.name, "name");
  const metadata = parseOptionalMetadata(body?.metadata);
  const ttl = parseOptionalTtl(body?.ttl);

  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;

  if (!apiKey || !apiSecret) {
    ctx.throw(500, "LiveKit credentials are not configured");
  }

  const token = new AccessToken(apiKey, apiSecret, {
    identity,
    name,
    metadata,
    ttl
  });

  token.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish: parseOptionalBoolean(body?.canPublish) ?? true,
    canSubscribe: parseOptionalBoolean(body?.canSubscribe) ?? true,
    canPublishData: parseOptionalBoolean(body?.canPublishData) ?? true
  });

  ctx.body = {
    token: await token.toJwt(),
    roomName,
    identity
  };
});

function parseRequiredString(value: unknown, fieldName: string) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw createBadRequest(`${fieldName} is required`);
  }

  return value.trim();
}

function parseOptionalString(value: unknown, fieldName: string) {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== "string") {
    throw createBadRequest(`${fieldName} must be a string`);
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseOptionalMetadata(value: unknown) {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value === "string") {
    return value;
  }

  try {
    return JSON.stringify(value);
  } catch {
    throw createBadRequest("metadata must be serializable");
  }
}

function parseOptionalTtl(value: unknown) {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value === "number" || typeof value === "string") {
    return value;
  }

  throw createBadRequest("ttl must be a number or string");
}

function parseOptionalBoolean(value: unknown) {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== "boolean") {
    throw createBadRequest("permission fields must be boolean");
  }

  return value;
}

function createBadRequest(message: string) {
  const error = new Error(message) as Error & { status: number };
  error.status = 400;
  return error;
}
