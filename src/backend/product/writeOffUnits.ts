// RF-IN-08, RF-IN-12, CU-08: units taken out of the stock, as a movement of the ledger with its reason, day and
// user; a counted product left below zero opens its anomaly (moveStock). Every device hears of the new stock
// (ADR-0029 §3). «Deshacer» never reaches the server: the client sends it 5 s later (ADR-0027 §3).
import type { Context } from "hono";
import { ApiError } from "@backend/app/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { catalogVersion } from "@backend/app/catalogVersion";
import { events } from "@backend/app/events";
import { moveStock } from "@backend/app/moveStock";
import type { WriteOffReason } from "@backend/db/tables/common";
import type { CatalogSaved } from "@shared/catalog/types";
import type { SaveWriteOff } from "@shared/product/types";

// The chips of the write-off dialog; anything else is what was written for «Otro» (RF-IN-12).
const chipReasons: Record<string, WriteOffReason> = {
  Rota: "breakage",
  Vencida: "expired",
  "Uso interno": "ownUse",
};

export const writeOffUnits = async (
  c: Context<AppEnv>,
  { productId, quantity, reason }: SaveWriteOff,
): Promise<CatalogSaved> => {
  const chip = chipReasons[reason];
  const version = await c.var.db.transaction().execute(async (trx) => {
    const found = await trx.selectFrom("product").select("id").where("id", "=", productId).executeTakeFirst();
    if (!found) throw new ApiError(404, "product_not_found", "The product does not exist.");
    await moveStock(trx, {
      kind: "writeOff",
      productId,
      originId: null,
      userId: c.var.session.userId,
      now: c.var.clock(),
      quantityMilli: Math.round(quantity * 1000),
      reason: chip ?? "other",
      reasonText: chip ? null : reason,
    });
    return catalogVersion(trx);
  });
  events.sendAll("catalogChanged", { version });
  return { version };
};
