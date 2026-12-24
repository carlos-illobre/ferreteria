// The signed-in user as the frame and Configuración show them (CU-01, CU-02): the name and initials come from
// the email, the only thing kept about a person (RNF-22); the fingerprint, from their last passkey; what they may
// do, as the route's guard read it on this request (ADR-0047 §4, RF-US-24); and which
// installation this is (RF-CF-21; S7 SRV-1: one whose environment is missing or misspelt says it does not know).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { signin } from "@backend/app/signin";
import { isPreproduction, isUnknownInstallation } from "@shared/backup/backupEnvironment";
import type { Installation, SignedInAccount } from "@shared/login/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";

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

const installationOf = (environment: string | undefined): Installation => {
  if (isUnknownInstallation(environment)) return "unknown";
  return isPreproduction(environment) ? "preproduction" : "usual";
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
    installation: installationOf(process.env["BACKUP_ENVIRONMENT"]),
  };
};
