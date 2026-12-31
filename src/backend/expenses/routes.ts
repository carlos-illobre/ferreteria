// Costos fijos (CU-15, RF-RE-03; ADR-0028, ADR-0034): the screen, reading a receipt's photo, saving a cost and
// confirming a recurring one.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import { accountCap } from "@backend/app/accountCap";
import type { AppEnv } from "@backend/app/appEnv";
import { photoReadings } from "@backend/reading/photoReadings";
import { audit } from "@backend/app/audit";
import { validBody } from "@modules/request-guard/server/validBody";
import { readPhoto } from "@backend/reading/readPhoto";
import { addCostSchema, confirmCostSchema } from "@shared/expenses/schemas";
import { addCost } from "./addCost";
import { confirmCost } from "./confirmCost";
import { expensesData } from "./expensesData";

export const routes = new Hono<AppEnv>()
  .get("/expenses", allow("expenses.manage"), async (c) => c.json(await expensesData(c.var)))
  .post("/read", allow("expenses.manage"), accountCap(photoReadings), async (c) =>
    c.json(await readPhoto(c, "receipt")),
  )
  .post("/add", allow("expenses.manage"), audit("expenses.added", { edits: ["fixed_cost"] }), async (c) =>
    c.json(await addCost(c, await validBody(c, addCostSchema))),
  )
  .post(
    "/confirm",
    allow("expenses.manage"),
    audit("expenses.confirmed", { edits: ["fixed_cost"] }),
    async (c) => c.json(await confirmCost(c, await validBody(c, confirmCostSchema))),
  );
