// A product's own screen (CU-06, CU-07, CU-08, RF-IN-06, RF-IN-07, RF-IN-08, RF-IN-12, RF-PR-02; ADR-0028): all
// that is known of it, where it is and its minimum, a write-off and the % chosen (from Productos too). Its barcode
// and its photo go through Productos's.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { audit } from "@backend/app/audit";
import { validBody } from "@modules/request-guard/server/validBody";
import { markupSchema, saleUnitSchema, stockPlaceSchema, writeOffSchema } from "@shared/product/schemas";
import { productFileData } from "./productFileData";
import { saveMarkup } from "./saveMarkup";
import { saveSaleUnit } from "./saveSaleUnit";
import { saveStockPlace } from "./saveStockPlace";
import { writeOffUnits } from "./writeOffUnits";

export const routes = new Hono<AppEnv>()
  .get("/file", allow("products.view"), async (c) =>
    c.json(await productFileData(c.var.db, c.var.clock(), c.req.query("id") ?? "")),
  )
  .post("/place", allow("products.edit"), audit("product.placeSaved", { edits: ["product"] }), async (c) =>
    c.json(await saveStockPlace(c, await validBody(c, stockPlaceSchema))),
  )
  .post("/writeOff", allow("products.edit"), audit("product.writtenOff", { edits: ["product"] }), async (c) =>
    c.json(await writeOffUnits(c, await validBody(c, writeOffSchema))),
  )
  .post("/markup", allow("products.edit"), audit("product.markupSaved", { edits: ["product"] }), async (c) =>
    c.json(await saveMarkup(c, await validBody(c, markupSchema))),
  )
  // RF-VE-18: what it is sold by.
  .post("/unit", allow("products.edit"), audit("product.unitSaved", { edits: ["product"] }), async (c) =>
    c.json(await saveSaleUnit(c, await validBody(c, saleUnitSchema))),
  );
