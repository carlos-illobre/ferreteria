// The signed-in user as the frame and Configuración show them (CU-01, CU-02): the name and initials come from
// the email, the only thing kept about a person (RNF-22); the fingerprint, from their last passkey; what they may
// do, as the route's guard read it on this request (ADR-0047 §4, RF-US-24). Which installation this is goes apart,
// also without a session (GET /api/login/installation, S7 UI-5).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { signin } from "@backend/app/signin";
import type { SignedInAccount } from "@shared/login/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { offlineOf } from "./offlineOf";

// RF-VE-15: on until they say otherwise.
const asksBeforeCharge = async ({ var: { db, session } }: Context<AppEnv>): Promise<boolean> => {
  const chosen = await db
    .selectFrom("user_charge_ask")
    .select("is_on")
    .where("user_id", "=", session.userId)
    .executeTakeFirst();
  return chosen?.is_on !== 0;
};

// «ana.perez@…» → «Ana Perez», «AP»; «ana@…» → «Ana», «AN».
const personOf = (email: string): { name: string; initials: string } => {
  const words = email
    .slice(0, email.indexOf("@"))
    .split(/[._+-]+/)
    .filter(Boolean);
  const name = words.map((word) => word[0]?.toUpperCase() + word.slice(1)).join(" ");
  const initials = words.length > 1 ? `${words[0]?.[0]}${words[1]?.[0]}` : name.slice(0, 2);
  return { name, initials: initials.toUpperCase() };
};

export const accountOf = async (c: Context<AppEnv>): Promise<SignedInAccount> => {
  const { db, session, permissions } = c.var;
  const passkeyAt = await signin.lastPasskeyAt(db, session.userId);
  // «02/12»: day and month of the business day it was registered.
  const registeredOn = passkeyAt && businessDay(new Date(passkeyAt)).slice(5).split("-").reverse().join("/");
  return {
    account: { email: session.email, ...personOf(session.email) },
    fingerprint: registeredOn ? { registeredOn } : null,
    permissions: permissionCatalog.permissions.map(({ id }) => id).filter((id) => permissions.has(id)),
    sessionRef: session.ref,
    offline: await offlineOf(c),
    asksBeforeCharge: await asksBeforeCharge(c),
  };
};
