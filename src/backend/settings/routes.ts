// Configuración (CU-02, RF-CF-01; ADR-0031 §7): the signed-in user's preferences. The app asks for them when it
// starts and keeps a copy on the device for the first frame; null while the user never chose any.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { audit } from "@backend/app/audit";
import { validBody } from "@modules/request-guard/server/validBody";
import { preferencesSchema } from "@shared/settings/schemas";
import type { Preferences } from "@shared/settings/types";
import { savePreferences } from "./savePreferences";

export const routes = new Hono<AppEnv>()
  .get("/preferences", allow.signedIn, async (c) => {
    const row = await c.var.db
      .selectFrom("user_preference")
      .select(["is_motion_on", "palette", "color_mode"])
      .where("user_id", "=", c.var.session.userId)
      .executeTakeFirst();
    const preferences: Preferences | null = row
      ? { isMotionOn: row.is_motion_on === 1, palette: row.palette, colorMode: row.color_mode }
      : null;
    return c.json(preferences);
  })
  .post(
    "/preferences",
    allow.signedIn,
    audit("settings.preferencesChanged", { edits: ["user_preference"] }),
    async (c) => c.json(await savePreferences(c, await validBody(c, preferencesSchema))),
  );
