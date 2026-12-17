// The signed-in user as the frame and Configuración show them (CU-01, CU-02): the name and initials come from
// the email, the only thing kept about a person (RNF-22); the fingerprint, from their last passkey.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import type { Account } from "@shared/login/types";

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

export const accountOf = async (c: Context<AppEnv>): Promise<Account> => {
  const { db, session } = c.var;
  const passkey = await db
    .selectFrom("passkey")
    .select("created_at")
    .where("user_id", "=", session.userId)
    .orderBy("created_at", "desc")
    .executeTakeFirst();
  // «02/12»: day and month of the business day it was registered.
  const registeredOn =
    passkey && businessDay(new Date(passkey.created_at)).slice(5).split("-").reverse().join("/");
  return {
    account: { email: session.email, ...personOf(session.email) },
    fingerprint: registeredOn ? { registeredOn } : null,
  };
};
