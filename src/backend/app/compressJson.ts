// ADR-0068 §3, ADR-0028 §4: the API's JSON goes out compressed when the client takes it, whatever web server is in front. Only
// JSON: an event stream, a photo and the catalogue, already compressed, go as they are; the built frontend left the build with
// its brotli copy (staticFrontend). What is smaller than the threshold is not worth it. An answer that carries what opens something (a code, a key, a link) is never compressed,
// here nor by whoever is in front (no-transform): its size would tell about it (BREACH).
import type { MiddlewareHandler } from "hono";
import { compress } from "hono/compress";
import type { AppEnv } from "./appEnv";

const thresholdBytes = 1024;
const holdsSecret = /^\/api\/(login|secrets|mail|backup|offline\/key|payslips\/(page|phone))(\/|$)/;
const isJson = (type: string): boolean => type.startsWith("application/json");

const gzipJson = compress({ encoding: "gzip", threshold: thresholdBytes, contentTypeFilter: isJson });

export const compressJson: MiddlewareHandler<AppEnv> = async (c, next) => {
  // Inside an answer told live: its text goes in the stream.
  if (c.env?.tell) return next();
  if (holdsSecret.test(c.req.path)) {
    await next();
    const kept = c.res.headers.get("Cache-Control");
    c.header("Cache-Control", kept ? `${kept}, no-transform` : "no-transform");
    return;
  }
  return gzipJson(c, async () => {
    await next();
    if (!isJson(c.res.headers.get("Content-Type") ?? "")) return;
    // Its size, which compress compares with the threshold.
    const body = await c.res.arrayBuffer();
    c.res = new Response(body, c.res);
    c.header("Content-Length", String(body.byteLength));
  });
};
