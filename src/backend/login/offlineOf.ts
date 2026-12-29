// RF-SC-02, RF-SC-11 (CU-25): whether this device goes on selling without internet, and for how long. On until the person says
// otherwise, only on a computer: the phone comes in a later stage.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { readParams } from "@backend/app/readParams";
import type { SignedInAccount } from "@shared/login/types";

export const offlineOf = async (c: Context<AppEnv>): Promise<SignedInAccount["offline"]> => {
  const { db, session } = c.var;
  const chosen = await db
    .selectFrom("user_offline")
    .select("is_on_computer")
    .where("user_id", "=", session.userId)
    .executeTakeFirst();
  const { offlineHours } = await readParams(db);
  return {
    isOn: session.device === "computer" && chosen?.is_on_computer !== 0,
    hours: offlineHours / 10_000,
  };
};
