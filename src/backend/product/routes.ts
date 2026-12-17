// A product's own screen (CU-06, CU-07, CU-08, RF-IN-06, RF-IN-07, RF-IN-08, RF-IN-12, RF-PR-02; ADR-0028): all
// that is known of it, where it is and its minimum, a write-off and the % chosen (from Productos too). Its barcode
// and its photo go through Productos's.
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { validBody } from "@backend/app/validBody";
import { markupSchema, stockPlaceSchema, writeOffSchema } from "@shared/product/schemas";
import { productFileData } from "./productFileData";
import { saveMarkup } from "./saveMarkup";
import { saveStockPlace } from "./saveStockPlace";
import { writeOffUnits } from "./writeOffUnits";

export const routes = new Hono<AppEnv>()
  .get("/file", async (c) => c.json(await productFileData(c.var.db, c.var.clock(), c.req.query("id") ?? "")))
  .post("/place", async (c) => c.json(await saveStockPlace(c, await validBody(c, stockPlaceSchema))))
  .post("/writeOff", async (c) => c.json(await writeOffUnits(c, await validBody(c, writeOffSchema))))
  .post("/markup", async (c) => c.json(await saveMarkup(c, await validBody(c, markupSchema))));
