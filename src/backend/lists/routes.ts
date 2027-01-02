// Planillas (CU-04, P-12; ADR-0025, ADR-0028, ADR-0067 §7): the screen, a sheet to be seen (CU-27, ADR-0059), a sheet's upload (.xlsx, .xls
// or .csv up to 20 MB, RF-LP-10), its import, and its way until it is imported (RF-LP-21): what it asks, its answers, and what to do
// with one that can not go on; and the VAT of the list in force, answered wrong (RF-LP-06).
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import { accountCap } from "@backend/app/accountCap";
import type { AppEnv } from "@backend/app/appEnv";
import { audit } from "@backend/app/audit";
import { saveFile } from "@backend/app/saveFile";
import { canAny } from "@modules/access/shared/can";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  answerSheetSchema,
  changeListVatSchema,
  decideSheetSchema,
  discardWaitingSchema,
  importSheetSchema,
  reportPriceSchema,
  settlePriceSchema,
  sheetToRedoSchema,
  undoAnswerSchema,
} from "@shared/lists/schemas";
import { securityLimits } from "@shared/security/securityLimits";
import { changeListVat } from "./changeListVat";
import { discardWaiting } from "./discardWaiting";
import { importSheet } from "./importSheet";
import { priceReaders } from "./productRow/priceReaders";
import { reportPrice, settlePrice } from "./productRow/priceDoubts";
import { productRowData } from "./productRow/productRowData";
import { listsData } from "./listsData";
import { answerSheet, decideSheet, pathOfSheet, redoRecipe } from "./path/pathRoutes";
import { undoAnswer } from "./path/undoAnswer";
import { unanswered } from "./path/unfinished";
import { seenLists } from "./seenLists";
import { sheetViewData } from "./sheetViewData";

// What an import changes: a supplier the first time, and the VAT answer of its format.
const edits = ["supplier", "parser_vat"] as const;

export const routes = new Hono<AppEnv>()
  .get("/lists", allow("lists.view"), async (c) => {
    const { db, clock, permissions } = c.var;
    const canImport = canAny(permissions, ["lists.import"]);
    return c.json(await (canImport ? listsData(db, clock()) : seenLists(db, clock())));
  })
  .get("/sheetView/:id", allow("lists.view"), async (c) => c.json(await sheetViewData(c, c.req.param("id"))))
  .get("/path/:sheetId", allow("lists.import"), async (c) =>
    c.json(await pathOfSheet(c, c.req.param("sheetId"))),
  )
  .get("/unanswered", allow("lists.import"), async (c) => c.json(await unanswered(c.var.db)))
  // RF-LP-23 RF-LP-24: a product's row in its supplier's sheet, and «Está mal».
  .get("/productRow/:productId", allow.anyOf(...priceReaders), async (c) =>
    c.json(await productRowData(c, c.req.param("productId"))),
  )
  .post(
    "/priceDoubt",
    allow.anyOf(...priceReaders),
    audit("lists.priceDoubted", { edits: [] }),
    accountCap({ perHour: securityLimits.priceDoubtsPerAccountHour }),
    async (c) => c.json(await reportPrice(c, await validBody(c, reportPriceSchema))),
  )
  .post("/settleDoubt", allow("lists.import"), audit("lists.priceSettled", { edits: [] }), async (c) => {
    const settled = await validBody(c, settlePriceSchema);
    await settlePrice(c, settled);
    return c.json(await productRowData(c, settled.productId));
  })
  .post("/sheet", allow("lists.import"), async (c) =>
    c.json({ file: await saveFile(c, ["xlsx", "xls", "csv"]) }),
  )
  .post("/import", allow("lists.import"), audit("lists.imported", { edits }), async (c) =>
    c.json(await importSheet(c, await validBody(c, importSheetSchema))),
  )
  .post("/answer", allow("lists.import"), audit("lists.answered", { edits }), async (c) =>
    c.json(await answerSheet(c, await validBody(c, answerSheetSchema))),
  )
  .post("/decide", allow("lists.import"), audit("lists.decided", { edits }), async (c) =>
    c.json(await decideSheet(c, await validBody(c, decideSheetSchema))),
  )
  .post("/undoAnswer", allow("lists.import"), audit("lists.answerUndone", { edits: [] }), async (c) =>
    c.json(await undoAnswer(c, await validBody(c, undoAnswerSchema))),
  )
  .post("/redoRecipe", allow("lists.import"), audit("lists.recipeRedone", { edits: [] }), async (c) =>
    c.json(await redoRecipe(c, await validBody(c, sheetToRedoSchema))),
  )
  .post("/vat", allow("lists.import"), audit("lists.vatChanged", { edits: ["parser_vat"] }), async (c) =>
    c.json(await changeListVat(c, await validBody(c, changeListVatSchema))),
  )
  .post("/discard", allow("lists.import"), audit("lists.notImported", { edits: [] }), async (c) =>
    c.json(await discardWaiting(c, (await validBody(c, discardWaitingSchema)).sheetId)),
  );
