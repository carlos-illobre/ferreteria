// Administración (CU-02, RF-CF-02..04; CU-01, RF-US-01, RF-US-11; CU-19, RF-US-18; ADR-0028): the screen, saving
// the parameters for everyone, the shop's hours (RF-CF-04), «Datos públicos» (RF-CF-16), the categories of fixed costs, who may sign in and the roles of each person; each with
// its permission (ADR-0047 §3). Giving and taking a role lets in whoever may give some role: the access module
// checks the one the case asks for. Each action is audited (ADR-0050): the staff and their roles, the parameters and
// the categories as they were and are.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import { audit } from "@backend/app/audit";
import type { AppEnv } from "@backend/app/appEnv";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  addCategorySchema,
  removeCategorySchema,
  saveParamsSchema,
  savePublicDataSchema,
  userEmailSchema,
} from "@shared/admin/schemas";
import { userRoleSchema } from "@shared/roles/schemas";
import { saveShopHoursSchema } from "@shared/shopHours/schemas";
import { addCategory } from "./addCategory";
import { addUser } from "./addUser";
import { adminOf } from "./adminOf";
import { adminParts } from "./adminParts";
import { changeUserRole } from "./changeUserRole";
import { removeCategory } from "./removeCategory";
import { removeUser } from "./removeUser";
import { saveParams } from "./saveParams";
import { savePublicData } from "./savePublicData";
import { saveShopHours } from "./saveShopHours";
import { userAccessOf } from "./userAccessOf";

const giving = ["users.roles", "users.rolesSelf", "fixed.giveAdmin", "fixed.giveSuperAdmin"];

// What each action changes by hand, for its audit (ADR-0050 §1): the account and the roles it loses or gets back.
const people = ["authorized_user", "user_role"];
const roles = ["user_role"];
const categories = ["fixed_cost_category"];

export const routes = new Hono<AppEnv>()
  .get("/admin", allow.anyOf(...adminParts.any), async (c) => c.json(await adminOf(c)))
  // RF-US-38: only a read, so it leaves nothing in Actividad (RF-AU-03) and asks for no fingerprint.
  .get("/userAccess", allow("users.access"), async (c) => c.json(await userAccessOf(c)))
  .post(
    "/params",
    allow.anyOf(...adminParts.params),
    audit("admin.paramsSaved", { edits: ["param"] }),
    async (c) => c.json(await saveParams(c, await validBody(c, saveParamsSchema))),
  )
  .post(
    "/shopHours",
    allow("params.business"),
    audit("admin.shopHoursSaved", { edits: ["param"] }),
    async (c) => c.json(await saveShopHours(c, await validBody(c, saveShopHoursSchema))),
  )
  .post(
    "/publicData",
    allow("params.edit"),
    audit("admin.publicDataSaved", { edits: ["public_setting"] }),
    async (c) => c.json(await savePublicData(c, await validBody(c, savePublicDataSchema))),
  )
  .post("/addUser", allow("users.manage"), audit("admin.userAdded", { edits: people }), async (c) =>
    c.json(await addUser(c, await validBody(c, userEmailSchema))),
  )
  .post(
    "/removeUser",
    allow.anyOf("users.manage", "fixed.removeAccount"),
    audit("admin.userRemoved", { edits: people }),
    async (c) => c.json(await removeUser(c, await validBody(c, userEmailSchema))),
  )
  .post(
    "/addCategory",
    allow("params.business"),
    audit("admin.categoryAdded", { edits: categories }),
    async (c) => c.json(await addCategory(c, await validBody(c, addCategorySchema))),
  )
  .post(
    "/removeCategory",
    allow("params.business"),
    audit("admin.categoryRemoved", { edits: categories }),
    async (c) => c.json(await removeCategory(c, await validBody(c, removeCategorySchema))),
  )
  .post("/giveRole", allow.anyOf(...giving), audit("admin.roleGiven", { edits: roles }), async (c) =>
    c.json(await changeUserRole(c, await validBody(c, userRoleSchema), "give")),
  )
  .post("/takeRole", allow.anyOf(...giving), audit("admin.roleTaken", { edits: roles }), async (c) =>
    c.json(await changeUserRole(c, await validBody(c, userRoleSchema), "take")),
  );
