// ADR-0029 §4, RF-LP-19: GET /api/catalog/full: every product row, gzipped (1–3 MB for 50.000 products). It goes
// as a gzip file with its length, not as an encoded answer, so the device can show how much has arrived.
import { gzipSync } from "node:zlib";
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import type { FullCatalog } from "@shared/catalog/types";
import { catalogRows } from "./catalogRows";
import { catalogVersion } from "./catalogVersion";

export const fullCatalog = async (c: Context<AppEnv>): Promise<Response> => {
  const version = await catalogVersion(c.var.db);
  const { rows } = await catalogRows(c.var.db, 0);
  const full: FullCatalog = { version, rows };
  const body = gzipSync(JSON.stringify(full));
  return c.body(body, 200, { "Content-Type": "application/gzip", "Content-Length": String(body.byteLength) });
};
