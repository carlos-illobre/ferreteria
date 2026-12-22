// RNF-29: the API's answers never go to the browser's cache, where private data would outlive a sign-out. Also
// on a refusal: the header is set after the error handler answered. Mount it after the host's own streams and
// files, which set their own cache headers.
import { createMiddleware } from "hono/factory";

export const noStore = createMiddleware(async (c, next) => {
  await next();
  c.header("Cache-Control", "private, no-store");
});
