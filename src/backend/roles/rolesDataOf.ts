// CU-19 RF-US-16 RF-US-36: what Roles shows: every role, and who may sign in with the roles of each, only for whoever gets
// them in Administración too (peopleReaders, ADR-0047 §3).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { peopleReaders } from "@backend/app/peopleReaders";
import { usersOf } from "@backend/app/usersOf";
import { canAny } from "@modules/access/shared/can";
import type { RolesData } from "@shared/roles/types";
import { rolesOf } from "./rolesOf";

export const rolesDataOf = async (c: Context<AppEnv>): Promise<RolesData> => ({
  roles: await rolesOf(c.var.db),
  ...(canAny(c.var.permissions, peopleReaders) ? { users: await usersOf(c) } : {}),
});
