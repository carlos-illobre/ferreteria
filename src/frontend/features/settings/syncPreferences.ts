// RF-CF-01, ADR-0031 §7: the look follows the user, not the device. When the app starts, the preferences saved
// on the server replace the device's copy (which drew the first frame); from then on, each change is saved. The
// mode is saved only once the user picked it with the sun and moon (null: follow each device's system).
import { effect } from "@preact/signals";
import type { theme } from "@modules/ui-kit/client/theme/theme";
import { getPreferences, savePreferences } from "./api";

// ui-kit/client/theme's theme, passed in so this runs without a page.
export type PreferencesLook = Pick<typeof theme, "chosenMode" | "palette" | "isMotionOn" | "apply">;

// Without the server (no connection, expired session) the device's copy stays, and the next change saves
// all three. Returns the stop.
export const syncPreferences = async (look: PreferencesLook): Promise<() => void> => {
  const saved = await getPreferences().catch(() => null);
  if (saved) look.apply({ mode: saved.colorMode, palette: saved.palette, isMotionOn: saved.isMotionOn });
  let isFirst = true;
  return effect(() => {
    const now = {
      isMotionOn: look.isMotionOn.value,
      palette: look.palette.value,
      colorMode: look.chosenMode.value,
    };
    if (isFirst) isFirst = false;
    else void savePreferences(now).catch(() => undefined);
  });
};
