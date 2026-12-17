// Historial de precios (CU-04, RF-LP-07, P-12b; ADR-0028): the screen, with the import asked for open (?imp=, from
// Planillas), and the changes of another import when it is chosen.
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { changesOf } from "./changesOf";
import { historyData } from "./historyData";

export const routes = new Hono<AppEnv>()
  .get("/history", async (c) =>
    c.json(await historyData(c.var.db, c.var.clock(), c.req.query("imp") ?? null)),
  )
  .get("/changes", async (c) => c.json(await changesOf(c.var.db, c.req.query("imp") ?? "")));
