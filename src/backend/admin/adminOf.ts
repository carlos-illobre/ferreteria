// CU-02, CU-19: what Administración shows, by parts (ADR-0047 §3): the values in use and the categories of fixed
// costs, the shop's hours and «Datos públicos» (RF-CF-16), who may sign in with their roles, and the roles that can be given, each only to whoever may see it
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
import { roleChoicesOf } from "./roleChoicesOf";
import { usersOf } from "./usersOf";

// Where Administración shows notices: above «Quién puede entrar».
const adminPlaces = ["users"] as const;

export const adminOf = async (c: Context<AppEnv>): Promise<AdminParts> => {
  const { db, permissions } = c.var;
  const params = canAny(permissions, adminParts.params)
    ? {
        values: await paramValues(db),
        shopHours: await readShopHours(db),
        categories: await costCategories(db),
        publicData: await publicDataOf(db),
      }
    : {};
  const users = canAny(permissions, adminParts.users) ? { users: await usersOf(c) } : {};
  const roles = canAny(permissions, adminParts.roles) ? { roles: await roleChoicesOf(db) } : {};
  const notices = await noticesOf(db, { permissions, now: c.var.clock(), places: adminPlaces });
  return { ...params, ...users, ...roles, ...(notices.length > 0 ? { notices } : {}) };
};
