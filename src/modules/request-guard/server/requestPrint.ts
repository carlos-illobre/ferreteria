// What an idempotency key is bound to (ADR-0054 §2): its request's method, its whole address and its body.
import type { Context } from "hono";
import { raiseBodyLimit, type RequestGuardEnv } from "./bodyLimit";

// What the request is: method and address, then its body's size and SHA-256 («unread» when the action never read it).
export const addressOf = (c: Context): string => {
  const { pathname, search } = new URL(c.req.url);
  return `${c.req.method} ${pathname}${search}`;
};

const fingerprint = async (body: ArrayBuffer): Promise<string> => {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", body));
  return `${body.byteLength} ${Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
};

export const bodyPrint = async (c: Context): Promise<string> => {
  try {
    return await fingerprint(await c.req.arrayBuffer());
  } catch {
    return "unread";
  }
};

// Read before the routes: the request gets its body back, as a new stream, so a route with a body cap of its own
// (hono/body-limit) still reads it, and its cap still counts it. The host's cap ran before this, so what is read here
// is never more than it allows.
const readAgainPrint = async (c: Context): Promise<string> => {
  const body = await c.req.arrayBuffer();
  c.req.raw = new Request(c.req.raw, { body });
  return fingerprint(body);
};

const isJson = (c: Context): boolean =>
  c.req.raw.body === null || String(c.req.header("Content-Type")).startsWith("application/json");

// A retry of a file is read only up to the size the first one had: a larger body is another request.
export const retryPrint = async (c: Context, saved: string, address: string): Promise<string> => {
  const bytes = Number(saved.slice(address.length + 1).split(" ")[0]);
  // The host's context carries the body limit (RequestGuardEnv): bodyLimit set it before.
  if (!isJson(c) && Number.isSafeInteger(bytes))
    raiseBodyLimit(c as unknown as Context<RequestGuardEnv>, bytes);
  return `${address} ${await bodyPrint(c)}`;
};

// A JSON body is known before the action runs; a file, only once the action read it (null until then).
export const firstPrint = async (c: Context, address: string): Promise<string | null> =>
  isJson(c) ? `${address} ${await readAgainPrint(c)}` : null;
