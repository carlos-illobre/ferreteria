// RF-CF-33, ADR-0048 §20: while a copy is being put in place, nothing may be written: whatever was would be left in the database that
// goes aside. What was already being written ends first (rested). Reading goes on. Whoever tries hears it in plain words, and the devices keep what they sell without
// internet, as with any answer of a server that cannot.
import type { Context, MiddlewareHandler } from "hono";
import { ApiError } from "@modules/request-guard/server/apiError";
import { isRead } from "@modules/request-guard/server/isRead";
import type { AppEnv } from "./appEnv";

// GETs that write: the key of what a device keeps (carryOver would not see it) and the returns from Google.
const writingReads = new Set(["/api/offline/key", "/api/backup/drive/callback", "/api/mail/callback"]);

const isWriting = ({ req }: Context<AppEnv>): boolean => !isRead(req.method) || writingReads.has(req.path);

let isOn = false;
// The ones let in that did not end yet.
const writing = new Set<Context<AppEnv>>();

const refuseWrites: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (!isWriting(c)) return next();
  if (isOn)
    throw new ApiError(
      503,
      "recovering",
      "Se está recuperando una copia de seguridad. En un minuto vuelve a andar: no se guardó nada.",
    );
  writing.add(c);
  await next().finally(() => writing.delete(c));
};

const lookEveryMs = 50;

// Whether all of them ended, but the one that asks, before that long.
const rested = async (own: Context<AppEnv>, withinMs: number): Promise<boolean> => {
  const others = (): boolean => [...writing].some((one) => one !== own);
  for (let waited = 0; others() && waited < withinMs; waited += lookEveryMs)
    await new Promise((next) => setTimeout(next, lookEveryMs));
  return !others();
};

export const maintenance = {
  begin: (): void => void (isOn = true),
  end: (): void => void (isOn = false),
  isOn: (): boolean => isOn,
  rested,
  refuseWrites,
};
