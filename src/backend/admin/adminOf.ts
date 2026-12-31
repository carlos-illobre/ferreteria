// CU-02, CU-19: what Administración shows, by parts (ADR-0047 §3): the values in use and the categories of fixed
// costs, the shop's hours and «Datos públicos» (RF-CF-16), the photos for the AI test while there are any (RF-GE-10,
// ADR-0052 §2), who may sign in with their roles, and the roles that can be given, each only to whoever may see it
// (adminParts); and the notices by permission of its places that the person may see (ADR-0047 §9).
import type { Context } from "hono";
import { costCategories } from "@backend/app/costCategories";
import type { AppEnv } from "@backend/app/appEnv";
import { noticesOf } from "@backend/app/noticesOf";
import { canAny } from "@modules/access/shared/can";
import type { AdminParts } from "@shared/admin/types";
import { adminParts } from "./adminParts";
import { paramValues } from "./paramValues";
import { publicDataOf } from "./publicDataOf";
import { readShopHours } from "@backend/app/readShopHours";
import { shownExamples } from "@backend/reading/shownExamples";
import { roleChoicesOf } from "./roleChoicesOf";
import { usersOf } from "@backend/app/usersOf";

// Where Administración shows notices: above «Quién puede entrar», above how long the activity is kept and above the photos for the AI test.
const adminPlaces = ["users", "activity", "aiExamples"] as const;

const examplesOf = async (c: Context<AppEnv>): Promise<Pick<AdminParts, "aiExamples">> => {
  const groups = await shownExamples(c.var.db);
  return groups.length > 0 ? { aiExamples: groups } : {};
};

// The values, the shop's hours and the rest of Parámetros, each for whoever may change it.
const parametersOf = async (c: Context<AppEnv>): Promise<AdminParts> => {
  const { db, permissions } = c.var;
  if (!canAny(permissions, adminParts.params)) return {};
  const business = canAny(permissions, adminParts.business)
    ? { shopHours: await readShopHours(db), categories: await costCategories(db) }
    : {};
  const system = canAny(permissions, adminParts.system)
    ? { publicData: await publicDataOf(db), ...(await examplesOf(c)) }
    : {};
  return { values: await paramValues(db, permissions), ...business, ...system };
};

export const adminOf = async (c: Context<AppEnv>): Promise<AdminParts> => {
  const { db, permissions } = c.var;
  const users = canAny(permissions, adminParts.users) ? { users: await usersOf(c) } : {};
  const roles = canAny(permissions, adminParts.roles) ? { roles: await roleChoicesOf(db) } : {};
  const notices = await noticesOf(db, { permissions, now: c.var.clock(), places: adminPlaces });
  return { ...(await parametersOf(c)), ...users, ...roles, ...(notices.length > 0 ? { notices } : {}) };
};
