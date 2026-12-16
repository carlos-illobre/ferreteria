// Body size (ADR-0043 §5): 100 KB for everything but the files, which get their kind's limit by the type they
// declare (photos 5 MB, sheets 20 MB). Caddy cuts first; this checks again. What the file really is, saveFile
// decides by its content.
import { bodyLimit } from "hono/body-limit";
import type { MiddlewareHandler } from "hono";
import { ApiError } from "./apiError";
import { fileKinds } from "./fileKinds";

const tooLarge = (): never => {
  throw new ApiError(413, "body_too_large", "The request is too large.");
};
const limitOf = (maxSize: number): MiddlewareHandler => bodyLimit({ maxSize, onError: tooLarge });

const standard = limitOf(100 * 1024);
const byType = new Map(Object.values(fileKinds).map((kind) => [kind.contentType, limitOf(kind.maxBytes)]));

export const bodyLimitByType: MiddlewareHandler = async (c, next) => {
  const type = c.req.header("Content-Type")?.split(";")[0]?.trim() ?? "";
  return (byType.get(type) ?? standard)(c, next);
};
