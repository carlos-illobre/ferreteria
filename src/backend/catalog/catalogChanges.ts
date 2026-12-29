// ADR-0029 §2: GET /api/catalog/changes?since=<version>: the rows changed after the version the device has and
// the ids it drops, with the database they come from (§4). The version is read before the rows: a change in between comes again next time, never lost.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { CatalogChanges } from "@shared/catalog/types";
import { bestSellersOf } from "@backend/app/bestSellersOf";
import { catalogRows } from "@backend/app/catalogRows";
import { catalogVersion } from "@backend/app/catalogVersion";
import { databaseId } from "@backend/app/databaseId";

const sinceOf = (c: Context<AppEnv>): number => {
  const since = c.req.query("since") ?? "";
  if (!/^\d{1,15}$/.test(since)) throw new ApiError(400, "invalid_since", "since must be a catalog version.");
  return Number(since);
};

// ADR-0029 §8: the best sellers, if the device says which ones it has (none: empty) and they are others.
const newSellers = async (c: Context<AppEnv>): Promise<Pick<CatalogChanges, "bestSellers">> => {
  const kept = c.req.query("sellers");
  if (kept === undefined) return {};
  const bestSellers = await bestSellersOf(c.var.db, c.var.clock());
  return bestSellers.mark === kept ? {} : { bestSellers };
};

export const catalogChanges = async (c: Context<AppEnv>): Promise<CatalogChanges> => {
  const since = sinceOf(c);
  const version = await catalogVersion(c.var.db);
  return {
    databaseId: await databaseId(c.var.db),
    version,
    ...(await catalogRows(c.var.db, since)),
    ...(await newSellers(c)),
  };
};
