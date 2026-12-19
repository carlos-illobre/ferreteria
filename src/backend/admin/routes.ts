// Administración (CU-02, RF-CF-02..04; CU-01, RF-US-01, RF-US-11; ADR-0028): the screen, saving the parameters
// for everyone, the categories of fixed costs and who may sign in; each with its permission (ADR-0047 §3).
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { validBody } from "@backend/app/validBody";
import {
  addCategorySchema,
  removeCategorySchema,
  saveParamsSchema,
  userEmailSchema,
} from "@shared/admin/schemas";
import { addCategory } from "./addCategory";
import { addUser } from "./addUser";
import { adminOf } from "./adminOf";
import { adminParts } from "./adminParts";
import { removeCategory } from "./removeCategory";
import { removeUser } from "./removeUser";
import { saveParams } from "./saveParams";

export const routes = new Hono<AppEnv>()
  .get("/admin", allow.anyOf(...adminParts.any), async (c) => c.json(await adminOf(c)))
  .post("/params", allow("params.edit"), async (c) =>
    c.json(await saveParams(c, await validBody(c, saveParamsSchema))),
  )
  .post("/addUser", allow("users.manage"), async (c) =>
    c.json(await addUser(c, await validBody(c, userEmailSchema))),
  )
  .post("/removeUser", allow.anyOf("users.manage", "fixed.removeAccount"), async (c) =>
    c.json(await removeUser(c, await validBody(c, userEmailSchema))),
  )
  .post("/addCategory", allow("params.edit"), async (c) =>
    c.json(await addCategory(c, await validBody(c, addCategorySchema))),
  )
  .post("/removeCategory", allow("params.edit"), async (c) =>
    c.json(await removeCategory(c, await validBody(c, removeCategorySchema))),
  );
