// Body size (ADR-0043 §5, ADR-0054 §2): the host's standardBytes for every request, before knowing who asks. Only a
// request that declares one of the host's file types and that mayUpload lets through goes on, with a body capped
// while it is read: standardBytes until the code that saves the file raises it (raiseBodyLimit), so a JSON route
// never takes a large body and nobody the host refuses sends more than standardBytes.
import type { Context, MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { createMiddleware } from "hono/factory";
import { guardCodes } from "../shared/protocol";
import { ApiError } from "./apiError";

// What the host's context type must include: the body this request may still send.
export interface RequestGuardEnv {
  Variables: { maxBodyBytes: number };
}

export interface BodyLimitOptions<E extends RequestGuardEnv> {
  standardBytes: number;
  // The Content-Type values (without parameters) that may carry a file.
  fileTypes: Iterable<string>;
  // Whether this request may send a file (in Ferrebress, whether it has a session).
  mayUpload: (c: Context<E>) => Promise<boolean>;
}

const tooLarge = (): ApiError => new ApiError(413, guardCodes.bodyTooLarge, "The request is too large.");

const capped = <E extends RequestGuardEnv>(
  c: Context<E>,
  body: ReadableStream<Uint8Array>,
): ReadableStream<Uint8Array> => {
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

// Before anyone asks who sends it: held back, a body would let an action run long after its session or its account
// ended (S4 SRV-1). One past the limit, or that never arrives whole, goes no further.
const readWhole = async (c: Context): Promise<void> => {
  if (c.req.raw.body === null) return;
  await c.req.arrayBuffer().catch(() => {
    throw tooLarge();
  });
};

const contentTypeOf = (c: Context): string => c.req.header("Content-Type")?.replace(/;.*/, "").trim() ?? "";

export const createBodyLimit = <E extends RequestGuardEnv>({
  standardBytes,
  fileTypes,
  mayUpload,
}: BodyLimitOptions<E>): MiddlewareHandler<E> => {
  const types = new Set(fileTypes);
  const standard = bodyLimit({
    maxSize: standardBytes,
    onError: () => {
      throw tooLarge();
    },
  });
  return createMiddleware<E>(async (c, next) => {
    c.set("maxBodyBytes", standardBytes);
    const { body } = c.req.raw;
    const isFile = body !== null && types.has(contentTypeOf(c));
    if (!isFile || !(await mayUpload(c)))
      return standard(c, async () => {
        await readWhole(c);
        await next();
      });
    c.req.raw = new Request(c.req.raw, { body: capped(c, body), duplex: "half" } as RequestInit);
    await next();
  });
};

// Called by the code that saves a file, before reading the body: the limit of the kinds its route accepts.
export const raiseBodyLimit = <E extends RequestGuardEnv>(c: Context<E>, bytes: number): void => {
  c.set("maxBodyBytes", bytes);
};
