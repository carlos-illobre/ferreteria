// RNF-29, ADR-0043 §9: the API's answers (costs, customers, debts, sales) never go to the browser's cache, where
// they would outlive «Salir». Mounted after the event channel and the files, which answer before it.
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "./appEnv";

export const noStore = createMiddleware<AppEnv>(async (c, next) => {
  await next();
  c.header("Cache-Control", "private, no-store");
});
