// Body size (ADR-0043 §5): requestBytes of securityLimits (100 KB) for every request, before knowing who asks. Only a request that declares a
// file type and already has a session goes on with a body capped while it is read: 100 KB until saveFile
// raises it to the limit of the kinds its route accepts (photos 5 MB, sheets 20 MB), so a JSON route never
// takes a large body and nobody without session sends more than 100 KB. Caddy cuts first; this checks again.
import { bodyLimit } from "hono/body-limit";
import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "./appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { fileKinds } from "./fileKinds";
import { securityLimits } from "@shared/security/securityLimits";
import { findSession } from "./findSession";

const standardBytes = securityLimits.requestBytes;
const tooLarge = (): ApiError => new ApiError(413, "body_too_large", "The request is too large.");
const standard = bodyLimit({
  maxSize: standardBytes,
  onError: () => {
    throw tooLarge();
  },
});
const fileTypes = new Set(Object.values(fileKinds).map((kind) => kind.contentType));

const capped = (c: Context<AppEnv>, body: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> => {
  let size = 0;
  return body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform: (chunk, out) => {
        size += chunk.byteLength;
        if (size > c.var.maxBodyBytes) throw tooLarge();
        out.enqueue(chunk);
      },
    }),
  );
};

const declaresFile = (c: Context<AppEnv>): boolean =>
  fileTypes.has(c.req.header("Content-Type")?.replace(/;.*/, "").trim() ?? "");

export const requestBodyLimit = createMiddleware<AppEnv>(async (c, next) => {
  c.set("maxBodyBytes", standardBytes);
  const { body } = c.req.raw;
  const isFile = body !== null && declaresFile(c);
  if (!isFile || !(await findSession(c))) return standard(c, next);
  c.req.raw = new Request(c.req.raw, { body: capped(c, body), duplex: "half" } as RequestInit);
  await next();
});
