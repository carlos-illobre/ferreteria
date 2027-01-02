// CU-04 step 5, RF-LP-07 RF-LP-21 RF-LP-22: how an import ended, as its screen shows it: new, up, down, the same and gone, the rows that were
// not read by why, the ones that stay with their price of before, and how many cells of the sheet were checked.
import { shopClock } from "@backend/app/shopClock";
import type { SheetResult } from "@shared/lists/sheetPathTypes";
import type { CheckedSheet } from "../replaceSheet";
import { groupBy } from "../settle/settling";
import { summaryDay } from "../summaryDay";
import type { PathRun } from "./pathTypes";

const averageOf = (ratios: number[]): number | null =>
  ratios.length
    ? Math.round((ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length - 1) * 1000) / 10
    : null;

const unreadOf = (unread: CheckedSheet["unread"]): SheetResult["unread"] =>
  [...groupBy(unread, ({ sheet, reason }) => JSON.stringify([sheet, reason.replace(/«.*?»/g, "«…»")]))].map(
    ([, rows]) => {
      const [{ sheet, reason }] = rows as [(typeof unread)[number]];
      const words = reason.replace(/^\w+: /, "");
      return {
        ...{ title: `${words.charAt(0).toUpperCase()}${words.slice(1)}`, note: "", tab: sheet },
        // 0: an old reader that does not say it.
        rows: rows.map(({ row }) => row).filter((row) => row > 0),
      };
    },
  );

const changesOf = async ({ db }: PathRun, importId: string) => {
  const rows = await db
    .selectFrom("list_price_change")
    .select(["before_e4", "now_e4"])
    .where("import_id", "=", importId)
    .execute();
  const ratios = rows.flatMap(({ before_e4, now_e4 }) => (before_e4 && now_e4 ? [now_e4 / before_e4] : []));
  return { up: ratios.filter((ratio) => ratio > 1), down: ratios.filter((ratio) => ratio < 1) };
};

const keptNames = async ({ db }: PathRun, supplierId: string, codes: string[]) => {
  if (!codes.length) return [];
  const rows = await db
    .selectFrom("product")
    .select(["code", "name"])
    .where("supplier_id", "=", supplierId)
    .where("is_price_kept", "=", 1)
    .$narrowType<{ code: string }>()
    .execute();
  return rows;
};

export const resultOf = async (run: PathRun, importId: string): Promise<SheetResult> => {
  const { db, sheet, clock } = run;
  const row = await db
    .selectFrom("list_import")
    .selectAll()
    .where("id", "=", importId)
    .executeTakeFirstOrThrow();
  const { checked } = await db
    .selectFrom("supplier_sheet")
    .select("checked")
    .where("id", "=", sheet.id)
    .executeTakeFirstOrThrow();
  const { unread, kept, gone, cellCount } = JSON.parse(String(checked)) as CheckedSheet;
  const { up, down } = await changesOf(run, importId);
  return {
    when: `${summaryDay(row.day, clock())}, ${shopClock(new Date(row.imported_at))}`,
    ...{ productCount: row.product_count, newCount: row.new_count, goneCount: row.gone_count },
    up: { count: up.length, averagePercent: averageOf(up) },
    down: { count: down.length, averagePercent: averageOf(down) },
    sameCount: row.product_count - row.new_count - up.length - down.length,
    ...{ unreadCount: unread.length, unread: unreadOf(unread), cellCount, gone },
    kept: await keptNames(run, row.supplier_id, kept),
  };
};
