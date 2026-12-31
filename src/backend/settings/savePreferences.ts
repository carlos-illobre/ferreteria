// RF-CF-01: the user's preferences, saved for every device (ADR-0031 §7); the last change wins.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { lockAccount } from "@backend/app/lockAccount";
import type { Preferences } from "@shared/settings/types";

export const savePreferences = async (c: Context<AppEnv>, preferences: Preferences): Promise<Preferences> => {
  const { userId } = c.var.session;
  const { isLargeText } = preferences;
  const row = {
    is_motion_on: preferences.isMotionOn ? (1 as const) : (0 as const),
    palette: preferences.palette,
    color_mode: preferences.colorMode,
    ...(isLargeText !== undefined && { is_large_text: isLargeText ? (1 as const) : (0 as const) }),
    updated_at: c.var.clock().toISOString(),
  };
  await c.var.db.transaction().execute(async (trx) => {
    await lockAccount(trx, userId);
    await trx
      .insertInto("user_preference")
      .values({ user_id: userId, ...row })
      .onConflict((conflict) => conflict.column("user_id").doUpdateSet(row))
      .execute();
  });
  return preferences;
};
