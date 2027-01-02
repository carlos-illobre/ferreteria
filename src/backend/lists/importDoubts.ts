// RF-LP-20 ADR-0067 §5: why a list that could be read is not imported until a person is sure: a column nobody knew, a list
// older than the one in force or already replaced, most of its codes gone, most prices down, or prices far from the usual. Each
// doubt is a phrase, shown as it is.
import type { Kysely } from "kysely";
import type { SheetBook } from "@backend/app/readBook";
import type { Database } from "@backend/db/schema";
import { countText } from "@modules/es-ar/shared/countText";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import { dayInName } from "./dayInName";
import { importRules } from "./importRules";
import { keptCodes, listInForce, type ListInForce } from "./listInForce";
import type { ParsedList } from "./parsedList";
import { newColumns, tableColumns } from "./recipe/tableColumns";
import type { StoredRecipe } from "./recipeStore";

export interface ReadSheet {
  recipe: StoredRecipe;
  book: SheetBook;
  list: ParsedList;
  fileName: string;
  fileHash: string;
}

const columnDoubt = ({ recipe, book }: ReadSheet): string[] => {
  const columns = newColumns(tableColumns(recipe.recipe, book), recipe.columns);
  if (!columns.length) return [];
  const names = columns.map((title) => `«${title}»`).join(", ");
  return [
    columns.length === 1
      ? `Tiene una columna nueva, ${names}, que no se va a leer.`
      : `Tiene columnas nuevas, ${names}, que no se van a leer.`,
  ];
};

const dayDoubt = ({ fileName }: ReadSheet, inForce: ListInForce): string[] => {
  const day = dayInName(fileName);
  if (day === null || inForce.day === null || day >= inForce.day) return [];
  return [`Es del ${dayMonth(day)} y la lista vigente es del ${dayMonth(inForce.day)}: es más vieja.`];
};

// The one in force, read again with another answer about VAT, was not replaced by any.
const replacedDoubt = async (
  db: Kysely<Database>,
  { fileHash }: ReadSheet,
  { supplierId, fileHash: inForce }: ListInForce,
): Promise<string[]> => {
  if (fileHash === inForce) return [];
  const before = await db
    .selectFrom("list_import")
    .select("day")
    .where("supplier_id", "=", supplierId)
    .where("file_hash", "=", fileHash)
    .orderBy("day", "desc")
    .executeTakeFirst();
  return before ? [`Ya se importó el ${dayMonth(before.day)} y después entró una más nueva.`] : [];
};

const codesDoubt = ({ list }: ReadSheet, inForce: ListInForce): string[] => {
  const total = inForce.prices.size;
  const kept = keptCodes(inForce, list);
  if (total < importRules.fewest || kept >= total * importRules.keptShare) return [];
  return [
    `De los ${formatThousands(total)} productos de la lista vigente trae ${formatThousands(kept)}: el resto quedaría discontinuado.`,
  ];
};

// How much each product in both lists changes: 0.1 is 10 % up. The symbolic prices say nothing.
const changesOf = ({ list }: ReadSheet, { prices }: ListInForce): number[] =>
  list.products.flatMap(({ code, listPriceE4 }) => {
    const before = prices.get(code) ?? 0;
    return before > 0 && listPriceE4 > 0 ? [listPriceE4 / before - 1] : [];
  });

const pricesDoubt = (sheet: ReadSheet, inForce: ListInForce): string[] => {
  const all = changesOf(sheet, inForce);
  const moved = all.filter((change) => change !== 0);
  const down = moved.filter((change) => change < 0).length;
  // Three times the price and a third of it are as far from the usual.
  const { usualChange } = importRules;
  const odd = all.filter((change) => change > usualChange || change < 1 / (1 + usualChange) - 1).length;
  const doubts: string[] = [];
  if (moved.length >= importRules.fewest && down > moved.length * importRules.downShare)
    doubts.push(
      `Bajan ${formatThousands(down)} de los ${formatThousands(moved.length)} precios que cambian.`,
    );
  if (odd >= importRules.fewest && odd > all.length * importRules.oddShare)
    doubts.push(
      `${countText(odd, "producto", { hasThousands: true })} con un cambio de precio de más del ${usualChange * 100} %.`,
    );
  return doubts;
};

export const importDoubts = async (db: Kysely<Database>, sheet: ReadSheet): Promise<string[]> => {
  const inForce = await listInForce(db, sheet.list.supplier);
  if (!inForce) return columnDoubt(sheet);
  return [
    ...columnDoubt(sheet),
    ...dayDoubt(sheet, inForce),
    ...(await replacedDoubt(db, sheet, inForce)),
    ...codesDoubt(sheet, inForce),
    ...pricesDoubt(sheet, inForce),
  ];
};
