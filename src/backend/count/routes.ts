// Inventario (CU-11, RF-IN-04, RF-IN-05, RF-IN-10, RF-IN-13): the screen and a count saved.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { audit } from "@backend/app/audit";
import { validBody } from "@modules/request-guard/server/validBody";
import { saveCountSchema } from "@shared/count/schemas";
import { countScreen } from "./countScreen";
import { saveCount } from "./saveCount";

export const routes = new Hono<AppEnv>()
  .get("/count", allow("count.save"), async (c) => c.json(await countScreen(c.var.db, c.var.clock())))
  .post("/save", allow("count.save"), audit("count.saved", { edits: ["product"] }), async (c) =>
    c.json(await saveCount(c, await validBody(c, saveCountSchema))),
  );
