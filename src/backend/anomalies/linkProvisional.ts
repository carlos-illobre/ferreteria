// RF-AN-02, RF-CO-08: «Vincular con el sugerido» or «Elegir otro»: the provisional product joins a listed one. Its
// stock moves to it (a «link» movement on each, CU-08) and the devices drop it from their catalog (ADR-0029 §2).
// Its unit goes with it when a person chose one and the listed one has none, and the stock in the listed one's (RF-VE-18).
// Returns the new catalog version, to tell the devices once the transaction commits.
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { businessDay } from "@backend/app/businessDay";
import { changeUnit } from "@backend/app/changeUnit";
import { unitColumns } from "@backend/app/unitColumns";
import { type OwnUnit, unitOfRow } from "@backend/app/unitOfRow";
import { productUnits } from "@shared/sell/productUnits";
import { newId } from "@backend/app/newId";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";

export interface ProvisionalLink {
  productId: string;
  // The suggested one or the one picked in the product finder («Elegir otro»).
  listedId: string;
  userId: string;
  now: Date;
}

// Read, then write (ADR-0022 §5): the provisional's stock, locked, still unlinked.
const lockedProvisional = async (trx: Transaction<Database>, productId: string) => {
  const row = await forUpdate(
    trx
      .selectFrom("product")
      .select(["stock_milli", "unit", "unit_content_milli"])
      .where("id", "=", productId)
      .where("status", "=", "provisional")
      .where("linked_product_id", "is", null),
  ).executeTakeFirst();
  if (!row) throw new ApiError(409, "provisional_linked", "The provisional product is already linked.");
  return { stockMilli: row.stock_milli, soldBy: unitOfRow(row) };
};

const ledgerRow = (
  link: ProvisionalLink,
  move: { productId: string; quantityMilli: number; after: number; unit: OwnUnit },
) => ({
  id: newId(link.now),
  product_id: move.productId,
  kind: "link" as const,
  quantity_milli: move.quantityMilli,
  stock_after_milli: move.after,
  ...unitColumns(move.unit),
  origin_id: link.productId,
  write_off_reason: null,
  reason_text: null,
  user_id: link.userId,
  created_at: link.now.toISOString(),
  day: businessDay(link.now),
});

// The listed one's, after taking the provisional's if it had none.
const unitOfListed = async (
  trx: Transaction<Database>,
  { listedId, userId, now }: ProvisionalLink,
  chosen: OwnUnit,
): Promise<OwnUnit> => {
  const row = await trx
    .selectFrom("product")
    .select(["unit", "unit_content_milli"])
    .where("id", "=", listedId)
    .where("status", "!=", "provisional")
    .where("linked_product_id", "is", null)
    .executeTakeFirst();
  if (!row) throw new ApiError(404, "product_not_found", "The product to link with does not exist.");
  if (row.unit !== null || chosen.content === null) return unitOfRow(row);
  await changeUnit(trx, { ...chosen, productId: listedId, userId, now });
  return chosen;
};

export const linkProvisional = async (trx: Transaction<Database>, link: ProvisionalLink): Promise<number> => {
  const { stockMilli, soldBy } = await lockedProvisional(trx, link.productId);
  const unit = await unitOfListed(trx, link, soldBy);
  const addedMilli = Math.round(stockMilli * productUnits(soldBy, unit));
  const listed = await trx
    .updateTable("product")
    .set((eb) => ({ stock_milli: eb("stock_milli", "+", addedMilli) }))
    .where("id", "=", link.listedId)
    .where("status", "!=", "provisional")
    .where("linked_product_id", "is", null)
    .returning("stock_milli")
    .executeTakeFirstOrThrow();
  await trx
    .updateTable("product")
    .set({ stock_milli: 0, linked_product_id: link.listedId })
    .where("id", "=", link.productId)
    .execute();
  await trx
    .insertInto("stock_movement")
    .values([
      ledgerRow(link, { productId: link.productId, quantityMilli: -stockMilli, after: 0, unit: soldBy }),
      ledgerRow(link, {
        ...{ productId: link.listedId, quantityMilli: addedMilli, after: listed.stock_milli },
        unit,
      }),
    ])
    .execute();
  return bumpCatalogVersion(trx, [link.productId, link.listedId]);
};
