// Administración (CU-02, RF-CF-02..04; CU-01, RF-US-01, RF-US-11; ADR-0028): the screen, saving the parameters
// for everyone, the categories of fixed costs and who may sign in.
import { Hono } from "hono";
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
import { removeCategory } from "./removeCategory";
import { removeUser } from "./removeUser";
import { saveParams } from "./saveParams";

export const routes = new Hono<AppEnv>()
  .get("/admin", async (c) => c.json(await adminOf(c)))
  .post("/params", async (c) => c.json(await saveParams(c, await validBody(c, saveParamsSchema))))
  .post("/addUser", async (c) => c.json(await addUser(c, await validBody(c, userEmailSchema))))
  .post("/removeUser", async (c) => c.json(await removeUser(c, await validBody(c, userEmailSchema))))
  .post("/addCategory", async (c) => c.json(await addCategory(c, await validBody(c, addCategorySchema))))
  .post("/removeCategory", async (c) =>
    c.json(await removeCategory(c, await validBody(c, removeCategorySchema))),
  );
