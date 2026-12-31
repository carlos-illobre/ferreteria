// The built frontend (ADR-0041 §5): files already compressed with brotli by the build (ADR-0028 §4), the
// hashed ones in assets/ cached for good, the rest revalidated; any other path is a screen of the app, so
// it gets index.html and the client router takes it from there. Apart, the page an employee opens their receipt with (/recibo, ADR-0063): it is
// not the app, and nothing keeps it.
import type { Context, MiddlewareHandler } from "hono";
import { serveStatic } from "@hono/node-server/serve-static";
import { privatePageHeaders } from "@shared/payslips/privatePageHeaders";

const cache = (path: string, c: Context): void => {
  const isHashed = path.includes("/assets/");
  c.header("Cache-Control", isHashed ? "public, max-age=31536000, immutable" : "no-cache");
};

const receiptPage = "/recibo";
const isReceiptPage = (path: string): boolean => path === receiptPage || path === `${receiptPage}.html`;

export const staticFrontend = (root: string): MiddlewareHandler => {
  const file = serveStatic({ root, precompressed: true, onFound: cache });
  const receipt = serveStatic({ root, path: "recibo.html", precompressed: true });
  const screen = serveStatic({ root, path: "index.html", precompressed: true, onFound: cache });
  return async (c, next) => {
    if (c.req.path.startsWith("/api/")) return next();
    if (isReceiptPage(c.req.path)) {
      for (const [name, value] of Object.entries(privatePageHeaders)) c.header(name, value);
      return receipt(c, next);
    }
    let app: Response | undefined;
    const found = await file(c, async () => {
      app = (await screen(c, next)) as Response | undefined;
    });
    return found ?? app;
  };
};
