// ADR-0029 §2: the device's rows with what changed: changed rows replace theirs or are added; dropped ids go.
import type { CatalogChanges, CatalogRow } from "@shared/catalog/types";

export const mergeRows = (
  rows: CatalogRow[],
  { rows: changed, deletedIds }: Pick<CatalogChanges, "rows" | "deletedIds">,
): CatalogRow[] => {
  if (!changed.length && !deletedIds.length) return rows;
  const byId = new Map(rows.map((row) => [row.id, row]));
  for (const id of deletedIds) byId.delete(id);
  for (const row of changed) byId.set(row.id, row);
  return [...byId.values()];
};
