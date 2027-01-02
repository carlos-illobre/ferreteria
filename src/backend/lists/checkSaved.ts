// RF-LP-22 ADR-0067 §8: the sheet rebuilt from what was just saved, inside the same transaction, and compared with the cells of the
// original as a person sees them. If a single one differs, nothing is saved.
import type { Selectable, Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import type { ReadSheet, ShownCellAt } from "./apart/jobTypes";
import { rebuild, type UsedProduct } from "./seen/rebuild";
import type { SeenBook } from "./seen/seenBook";
import type { Mark } from "./seen/shownNumbers";

const keyOf = ({ tab, row, column }: { tab: string; row: number; column: number }): string =>
  `${row} ${column} ${tab}`;

const seenOf = (shown: ShownCellAt[]): SeenBook => {
  const cells = new Map(shown.map((cell) => [keyOf(cell), cell]));
  return {
    ...{ tabs: [], rowAt: () => null },
    textAt: (place) => cells.get(keyOf(place))?.text ?? null,
    marksOf: (place) => new Set<Mark>(cells.get(keyOf(place))?.marks),
  };
};

type Saved = Selectable<Database["product"]>;

// What the system will use, read from the database; only where it came from is the reading's.
const usedOf = (saved: Saved, { place, sheet }: ReadSheet["products"][number]): UsedProduct => ({
  code: saved.code as string,
  ...{ name: saved.name, brand: saved.brand, presentation: saved.presentation },
  ...{ unitsPerPack: saved.units_per_pack, listPriceE4: saved.list_price_e4 as number },
  vatRateE2: saved.is_vat_general ? null : saved.vat_rate_e2,
  ...{ quantityNote: saved.quantity_note, offerPriceE4: saved.offer_price_e4 },
  ...{ offerUntilDay: saved.offer_until_day, sheet },
  ...(place ? { place } : {}),
});

// How many cells were compared, all of them equal.
export const checkSaved = async (
  trx: Transaction<Database>,
  supplierId: string,
  { products, shown }: Pick<ReadSheet, "products" | "shown">,
): Promise<number> => {
  const rows = await trx
    .selectFrom("product")
    .selectAll()
    .where("supplier_id", "=", supplierId)
    .where("status", "!=", "discontinued")
    .execute();
  const saved = new Map(rows.map((row) => [row.code, row]));
  const used = products.flatMap((product) => {
    const row = saved.get(product.code);
    return row ? [usedOf(row, product)] : [];
  });
  const { cellCount, mismatches } = rebuild(seenOf(shown), used);
  if (mismatches.length || used.length !== products.length)
    throw new Error("What was saved of a list is not what its sheet says: nothing was imported.");
  return cellCount;
};
