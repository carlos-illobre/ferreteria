// The built frontend (ADR-0041 §5): files already compressed with brotli by the build (ADR-0028 §4), the
// hashed ones in assets/ cached for good, the rest revalidated; any other path is a screen of the app, so
// it gets index.html and the client router takes it from there.
import type { Context, MiddlewareHandler } from "hono";
import { serveStatic } from "@hono/node-server/serve-static";

const cache = (path: string, c: Context): void => {
  const isHashed = path.includes("/assets/");
  c.header("Cache-Control", isHashed ? "public, max-age=31536000, immutable" : "no-cache");
};

export const staticFrontend = (root: string): MiddlewareHandler => {
  const file = serveStatic({ root, precompressed: true, onFound: cache });
  const screen = serveStatic({ root, path: "index.html", precompressed: true, onFound: cache });
  return async (c, next) => {
    if (c.req.path.startsWith("/api/")) return next();
    let app: Response | undefined;
    const found = await file(c, async () => {
      app = (await screen(c, next)) as Response | undefined;
    });
    return found ?? app;
  };
};
