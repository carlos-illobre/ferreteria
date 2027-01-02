// POST /api/lists/vat (RF-LP-06): «¿Incluye IVA?» of the list in force was answered wrong: its products, its sheet, its import and the
// answer of its format take the right one, as if it had been imported so; Actividad keeps what was before and after.
import type { Context } from "hono";
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { events } from "@backend/app/events";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { ChangeListVat } from "@shared/lists/sheetPathTypes";
import type { ListsData } from "@shared/lists/types";
import { listsData } from "./listsData";
import { saveVatAnswer } from "./saveVatAnswer";

const sheetInForce = async (db: Kysely<Database>, sheetId: string) => {
  const sheet = await db
    .selectFrom("supplier_sheet")
    .innerJoin("supplier", "supplier.id", "supplier_sheet.supplier_id")
    .select(["supplier.id", "supplier.name", "parser_id", "is_with_vat"])
    .where("supplier_sheet.id", "=", sheetId)
    .where("state", "=", "current")
    .executeTakeFirst();
  if (!sheet) throw new ApiError(404, "sheet_not_found", "The sheet is not in force any more.");
  return sheet;
};

type InForceSheet = Awaited<ReturnType<typeof sheetInForce>>;

const write = (
  c: Context<AppEnv>,
  sheet: InForceSheet,
  { sheetId, isWithVat }: ChangeListVat,
): Promise<number> =>
  c.var.db.transaction().execute(async (trx) => {
    // Another list may have taken its place meanwhile.
    await sheetInForce(trx, sheetId);
    const is_with_vat = isWithVat ? (1 as const) : (0 as const);
    const rows = await trx
      .updateTable("product")
      .set({ is_list_with_vat: is_with_vat })
      .where("supplier_id", "=", sheet.id)
      .where("code", "is not", null)
      .where("status", "!=", "discontinued")
      .returning("id")
      .execute();
    await trx
      .updateTable("supplier_sheet")
      .set({ is_with_vat, vat_source: "answered" })
      .where("id", "=", sheetId)
      .execute();
    const last = trx
      .selectFrom("list_import")
      .select("id")
      .where("supplier_id", "=", sheet.id)
      .orderBy("imported_at", "desc")
      .orderBy("id", "desc")
      .limit(1);
    await trx.updateTable("list_import").set({ is_with_vat }).where("id", "in", last).execute();
    if (sheet.parser_id)
      await saveVatAnswer(trx, {
        ...{ parserId: sheet.parser_id, supplier: sheet.name, isWithVat },
        ...{ userId: c.var.session.userId, now: c.var.clock() },
      });
    return bumpCatalogVersion(
      trx,
      rows.map(({ id }) => id),
    );
  });

export const changeListVat = async (c: Context<AppEnv>, sent: ChangeListVat): Promise<ListsData> => {
  const { db, clock } = c.var;
  const sheet = await sheetInForce(db, sent.sheetId);
  auditSummary({ targets: [{ kind: "supplier", id: sheet.id, name: null }] });
  if (sheet.is_with_vat !== (sent.isWithVat ? 1 : 0))
    events.sendAll("catalogChanged", { version: await write(c, sheet, sent) });
  return listsData(db, clock());
};
