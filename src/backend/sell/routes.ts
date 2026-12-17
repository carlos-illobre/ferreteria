// Vender (CU-09, CU-07; ADR-0028): the screen, the prices checked before charging (RF-PR-13) and the charge.
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { validBody } from "@backend/app/validBody";
import { chargeSaleSchema, checkPricesSchema } from "@shared/sell/schemas";
import { chargeSale } from "./chargeSale";
import { checkPrices } from "./checkPrices";
import { sellScreen } from "./sellScreen";

export const routes = new Hono<AppEnv>()
  .get("/sell", async (c) => c.json(await sellScreen(c.var.db)))
  .post("/checkPrices", async (c) =>
    c.json(await checkPrices(c.var.db, c.var.clock(), await validBody(c, checkPricesSchema))),
  )
  .post("/charge", async (c) => c.json(await chargeSale(c, await validBody(c, chargeSaleSchema))));
