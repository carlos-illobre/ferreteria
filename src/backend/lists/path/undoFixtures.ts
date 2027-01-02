// Tests only: a list in force and another one that asks about a jump of its first price, with the wait after the last answer on (RF-LP-21). The
// timer is not armed: each test moves the clock.
import type { StartContext } from "@backend/app/featureModules";
import type { SheetPath } from "@shared/lists/sheetPathTypes";
import { listsApp, postJson, sheetOf, type ListsApp, type TestRow } from "../testLists";
import { importWait } from "./importWait";
import { pathOf, say } from "./pathFixtures";

export const at = (seconds: number): string => new Date(Date.UTC(2026, 11, 16, 15, 0, seconds)).toISOString();
export const startOf = ({ db, filesDir }: ListsApp, seconds: number): StartContext => ({
  ...{ db, filesDir, clock: () => new Date(at(seconds)) },
});

export const list = (by: number): TestRow[] =>
  Array.from({ length: 12 }, (_, one): TestRow => [
    `L${one}`,
    `Artículo ${one}`,
    100 + ((one * 37) % 90) * 3 + by,
  ]);
export const jump = list(1).map((row, one): TestRow => (one ? row : [row[0], row[1], 900]));

// A list in force, and another one with a jump to answer.
export const asking = async (rows = jump): Promise<{ app: ListsApp; sheetId: string }> => {
  const app = await listsApp();
  await app.importSheet(sheetOf("erpa", list(0)), { fileName: "ERPA 14-12-2026.csv" });
  importWait.seconds = 10;
  const { sheetId } = pathOf(
    await app.importSheet(sheetOf("erpa", rows), { fileName: "ERPA 15-12-2026.csv" }),
  );
  return { app, sheetId };
};
export const answered = async (): Promise<{ app: ListsApp; path: SheetPath }> => {
  const { app, sheetId } = await asking();
  return { app, path: await say(app, sheetId, "900") };
};
export const undo = (app: ListsApp, { sheetId, undo: last }: SheetPath): Promise<Response> =>
  app.request("/api/lists/undoAnswer", postJson({ sheetId, answerId: String(last?.id) }));
export const priceOf = async ({ db }: ListsApp): Promise<number> => {
  const row = await db
    .selectFrom("product")
    .select("list_price_e4")
    .where("code", "=", "L0")
    .executeTakeFirst();
  return Number(row?.list_price_e4) / 10_000;
};
