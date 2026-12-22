// Administración (CU-02, RF-CF-02..04; CU-01, RF-US-01, RF-US-11; CU-19, RF-US-18; ADR-0028): the screen, saving
// the parameters for everyone, the categories of fixed costs, who may sign in and the roles of each person; each with
// its permission (ADR-0047 §3). Giving and taking a role lets in whoever may give some role: the access module
// checks the one the case asks for.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  addCategorySchema,
  removeCategorySchema,
  saveParamsSchema,
  userEmailSchema,
} from "@shared/admin/schemas";
import { userRoleSchema } from "@shared/roles/schemas";
import { addCategory } from "./addCategory";
import { addUser } from "./addUser";
import { adminOf } from "./adminOf";
import { adminParts } from "./adminParts";
import { changeUserRole } from "./changeUserRole";
import { removeCategory } from "./removeCategory";
import { removeUser } from "./removeUser";
import { saveParams } from "./saveParams";

const giving = [
  "users.roles",
  "users.rolesSelf",
  "fixed.rolesOfAdmin",
  "fixed.giveAdmin",
  "fixed.giveSuperAdmin",
];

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
  )
  .post("/giveRole", allow.anyOf(...giving), async (c) =>
    c.json(await changeUserRole(c, await validBody(c, userRoleSchema), "give")),
  )
  .post("/takeRole", allow.anyOf(...giving), async (c) =>
    c.json(await changeUserRole(c, await validBody(c, userRoleSchema), "take")),
  );
