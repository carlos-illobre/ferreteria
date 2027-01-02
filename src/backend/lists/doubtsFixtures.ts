// Tests only: a supplier with a list of twenty products in force, and the next one (RF-LP-20).
import type { ImportAnswer, SupplierList } from "@shared/lists/types";
import { shippedRecipes } from "./shippedRecipes";
import { listsApp, postJson, sheetOf, testRecipe, type ListsApp } from "./testLists";

// Twenty products; change gives each one its price.
export const rows = (
  change: (price: number, at: number) => number = (price) => price,
  count = 20,
): [string, string, number][] =>
  Array.from({ length: count }, (_, at) => [`P${at}`, `Producto ${at}`, change(100 + at, at)]);

export const lastImport = (app: ListsApp): Promise<number> =>
  app.db
    .selectFrom("list_import")
    .select("id")
    .execute()
    .then((all) => all.length);

export const appWith = async (
  fileName = "lista 10-12-2026.csv",
  isWithVat: boolean | null = false,
): Promise<ListsApp> => {
  shippedRecipes.push(testRecipe("acme", "Acme", isWithVat));
  const app = await listsApp();
  await app.importSheet(sheetOf("acme", rows()), { fileName, isWithVat });
  app.setNow("2026-12-17T15:00:00.000Z");
  return app;
};

export const sheetAnomalies = ({ db }: ListsApp): Promise<{ closed_at: string | null }[]> =>
  db.selectFrom("anomaly").select("closed_at").where("type", "=", "sheetWithoutParser").execute();

export const waitOf = (answer: ImportAnswer): SupplierList["wait"] =>
  (answer as Extract<ImportAnswer, { kind: "unread" }>).list.wait;
export const sent = async (app: ListsApp, list: SupplierList, isSure: boolean): Promise<ImportAnswer> => {
  const file = String(list.fileUrl).replace("/api/files/", "");
  const body = { file, fileName: list.file, isWithVat: null, isSure };
  return (await app.request("/api/lists/import", postJson(body))).json() as Promise<ImportAnswer>;
};
