// POST /api/product/unit (RF-VE-18): what a product is sold by, chosen by a person (changeUnit). The last choice wins, and «Deshacer»
// saves the one before. Every device hears of its new price and stock (ADR-0029 §3).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { catalogVersion } from "@backend/app/catalogVersion";
import { changeUnit } from "@backend/app/changeUnit";
import { events } from "@backend/app/events";
import type { CatalogSaved } from "@shared/catalog/types";
import type { SaveSaleUnit } from "@shared/product/types";

export const saveSaleUnit = async (c: Context<AppEnv>, chosen: SaveSaleUnit): Promise<CatalogSaved> => {
  const version = await c.var.db.transaction().execute(async (trx) => {
    await changeUnit(trx, { ...chosen, userId: c.var.session.userId, now: c.var.clock() });
    return catalogVersion(trx);
  });
  events.sendAll("catalogChanged", { version });
  return { version };
};
