// Planillas (CU-04, P-12; ADR-0025, ADR-0028): the screen, a sheet to be seen (CU-27, ADR-0059), a sheet's upload (.xlsx, .xls or .csv up to 20 MB,
// RF-LP-10), its import, with the answer to the VAT question when its recipe does not know it (RF-LP-06), and «No importar» one
// that leaves doubts (RF-LP-20).
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { audit } from "@backend/app/audit";
import { saveFile } from "@backend/app/saveFile";
import { canAny } from "@modules/access/shared/can";
import { validBody } from "@modules/request-guard/server/validBody";
import { discardWaitingSchema, importSheetSchema } from "@shared/lists/schemas";
import { discardWaiting } from "./discardWaiting";
import { importSheet } from "./importSheet";
import { listsData } from "./listsData";
import { seenLists } from "./seenLists";
import { sheetViewData } from "./sheetViewData";

export const routes = new Hono<AppEnv>()
  .get("/lists", allow("lists.view"), async (c) => {
    const { db, filesDir, clock, permissions } = c.var;
    const canImport = canAny(permissions, ["lists.import"]);
    return c.json(await (canImport ? listsData(db, filesDir, clock()) : seenLists(db, clock())));
  })
  .get("/sheetView/:id", allow("lists.view"), async (c) => c.json(await sheetViewData(c, c.req.param("id"))))
  .post("/sheet", allow("lists.import"), async (c) =>
    c.json({ file: await saveFile(c, ["xlsx", "xls", "csv"]) }),
  )
  .post(
    "/import",
    allow("lists.import"),
    audit("lists.imported", { edits: ["supplier", "parser_vat"] }),
    async (c) => c.json(await importSheet(c, await validBody(c, importSheetSchema))),
  )
  .post("/discard", allow("lists.import"), audit("lists.notImported", { edits: [] }), async (c) =>
    c.json(await discardWaiting(c, (await validBody(c, discardWaitingSchema)).sheetId)),
  );
