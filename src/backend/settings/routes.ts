// Configuración (CU-02, RF-CF-01; ADR-0031 §7): the signed-in user's preferences. The app asks for them when it
// starts and keeps a copy on the device for the first frame; null while the user never chose any.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { audit } from "@backend/app/audit";
import { accountCap } from "@backend/app/accountCap";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  chargeAskSchema,
  offlineChoiceSchema,
  preferencesSchema,
  shortcutsSchema,
} from "@shared/settings/schemas";
import { securityLimits } from "@shared/security/securityLimits";
import type { Preferences, Shortcuts } from "@shared/settings/types";
import { saveChargeAsk } from "./saveChargeAsk";
import { saveOffline } from "./saveOffline";
import { savePreferences } from "./savePreferences";
import { saveShortcuts } from "./saveShortcuts";
import { shortcutsOf } from "./shortcutsOf";

export const routes = new Hono<AppEnv>()
  .get("/preferences", allow.signedIn, async (c) => {
    const row = await c.var.db
      .selectFrom("user_preference")
      .select(["is_motion_on", "palette", "color_mode", "is_large_text"])
      .where("user_id", "=", c.var.session.userId)
      .executeTakeFirst();
    const preferences: Preferences | null = row
      ? {
          ...{ isMotionOn: row.is_motion_on === 1, palette: row.palette, colorMode: row.color_mode },
          isLargeText: row.is_large_text === 1,
        }
      : null;
    return c.json(preferences);
  })
  .post(
    "/preferences",
    allow.signedIn,
    audit("settings.preferencesChanged", { edits: ["user_preference"] }),
    accountCap({ perHour: securityLimits.savesPerAccountHour }),
    async (c) => c.json(await savePreferences(c, await validBody(c, preferencesSchema))),
  )
  // RF-SC-02: what was chosen comes with the account (login/offlineOf.ts).
  .post(
    "/offline",
    allow.signedIn,
    audit("settings.offlineChanged", { edits: ["user_offline"] }),
    accountCap({ perHour: securityLimits.savesPerAccountHour }),
    async (c) => c.json(await saveOffline(c, await validBody(c, offlineChoiceSchema))),
  )
  // RF-VE-15: it comes with the account too.
  .post(
    "/chargeAsk",
    allow.signedIn,
    audit("settings.chargeAskChanged", { edits: ["user_charge_ask"] }),
    accountCap({ perHour: securityLimits.savesPerAccountHour }),
    async (c) => c.json(await saveChargeAsk(c, await validBody(c, chargeAskSchema))),
  )
  // CU-24 part B, RF-TE-26, ADR-0058 §5: the keys the person changed, for any computer they use.
  .get("/shortcuts", allow.signedIn, async (c) =>
    c.json<Shortcuts>({ choices: await shortcutsOf(c.var.db, c.var.session.userId) }),
  )
  .post(
    "/shortcuts",
    allow.signedIn,
    audit("settings.shortcutsChanged", { edits: ["user_shortcut"] }),
    accountCap({ perHour: securityLimits.savesPerAccountHour }),
    async (c) => c.json(await saveShortcuts(c, await validBody(c, shortcutsSchema))),
  );
