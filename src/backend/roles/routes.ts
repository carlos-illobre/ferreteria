// Roles (CU-19, RF-US-16 to RF-US-28; ADR-0028, ADR-0047 §3): the screen, saving and deleting a role, and who can
// give a missing permission. The access module checks the exact permission of each case; the guard lets in whoever
// may use the screen: «Roles», or «Cambiar el rol Administrador» for the Administrador alone. Saving and deleting are
// audited with the role and its permissions before and after (ADR-0050, RF-AU-12).
import { Hono } from "hono";
import * as v from "valibot";
import { allow } from "@backend/app/access";
import { audit } from "@backend/app/audit";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { validBody } from "@modules/request-guard/server/validBody";
import { grantAskSchema, roleDeletionSchema, roleDraftSchema } from "@shared/roles/schemas";
import { changeRole } from "./changeRole";
import { grantersOf } from "./grantersOf";
import { removeRole } from "./removeRole";
import { rolesOf } from "./rolesOf";

const editing = ["roles.manage", "fixed.editAdmin"];
// A role and its permissions, before and after (RF-AU-12).
const role = ["role", "role_permission"];

export const routes = new Hono<AppEnv>()
  .get("/roles", allow.anyOf(...editing), async (c) => c.json({ roles: await rolesOf(c.var.db) }))
  .post("/save", allow.anyOf(...editing), audit("roles.saved", { edits: role }), async (c) =>
    c.json(await changeRole(c, await validBody(c, roleDraftSchema))),
  )
  .post(
    "/delete",
    allow("roles.manage"),
    audit("roles.deleted", { edits: [...role, "user_role"] }),
    async (c) => c.json(await removeRole(c, await validBody(c, roleDeletionSchema))),
  )
  // RF-US-22, RF-US-28: anyone signed in may ask who can give them what they lack.
  .get("/grant", allow.signedIn, async (c) => {
    const ask = v.safeParse(grantAskSchema, { permission: c.req.query("permission") });
    if (!ask.success) throw new ApiError(400, "invalid_query", "The permission is too long.");
    return c.json(await grantersOf(c, ask.output));
  });
