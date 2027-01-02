// RF-CF-33, ADR-0048 §20: while a copy is being put in place, nothing may be written: whatever was would be left in the database that
// goes aside. Reading goes on. Whoever tries hears it in plain words, and the devices keep what they sell without
// internet, as with any answer of a server that cannot.
import type { MiddlewareHandler } from "hono";
import { ApiError } from "@modules/request-guard/server/apiError";
import { isRead } from "@modules/request-guard/server/isRead";
import type { AppEnv } from "./appEnv";

let isOn = false;

const refuseWrites: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (isOn && !isRead(c.req.method))
    throw new ApiError(
      503,
      "recovering",
      "Se está recuperando una copia de seguridad. En un minuto vuelve a andar: no se guardó nada.",
    );
  await next();
};

export const maintenance = {
  begin: (): void => void (isOn = true),
  end: (): void => void (isOn = false),
  isOn: (): boolean => isOn,
  refuseWrites,
};
