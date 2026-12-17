// Costos fijos (CU-15, RF-RE-03; ADR-0028, ADR-0034): the screen, reading a receipt's photo, saving a cost and
// confirming a recurring one.
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { validBody } from "@backend/app/validBody";
import { readPhoto } from "@backend/reading/readPhoto";
import { addCostSchema, confirmCostSchema } from "@shared/expenses/schemas";
import { addCost } from "./addCost";
import { confirmCost } from "./confirmCost";
import { expensesData } from "./expensesData";

export const routes = new Hono<AppEnv>()
  .get("/expenses", async (c) => c.json(await expensesData(c.var.db, c.var.clock())))
  .post("/read", async (c) => c.json(await readPhoto(c, "receipt")))
  .post("/add", async (c) => c.json(await addCost(c, await validBody(c, addCostSchema))))
  .post("/confirm", async (c) => c.json(await confirmCost(c, await validBody(c, confirmCostSchema))));
