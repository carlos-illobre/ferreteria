// ADR-0029 §4, RF-LP-19: GET /api/catalog/full: every product row, gzipped (1–3 MB for 50.000 products). It goes
// as a gzip file with its length, not as an encoded answer, so the device can show how much has arrived.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { fullCatalogGzip } from "@backend/app/fullCatalogGzip";

export const fullCatalog = async (c: Context<AppEnv>): Promise<Response> => {
  const body = await fullCatalogGzip(c.var.db, c.var.clock());
  return c.body(body, 200, { "Content-Type": "application/gzip", "Content-Length": String(body.byteLength) });
};
