// RF-CF-01, ADR-0031 §7: the look follows the user, not the device. When the app starts, the preferences saved
// on the server replace the device's copy (which drew the first frame); from then on, each change is saved. The
// mode is saved only once the user picked it with the sun and moon (null: follow each device's system).
import { effect } from "@preact/signals";
import type { theme } from "@modules/ui-kit/client/theme/theme";
import type { Preferences } from "@shared/settings/types";
import { getPreferences, savePreferences } from "./api";

// ui-kit/client/theme's theme, passed in so this runs without a page.
export type PreferencesLook = Pick<typeof theme, "chosenMode" | "palette" | "isMotionOn" | "apply">;

const shownBy = (look: PreferencesLook): Preferences => ({
  isMotionOn: look.isMotionOn.value,
  palette: look.palette.value,
  colorMode: look.chosenMode.value,
});

const isSame = (one: Preferences, other: Preferences): boolean =>
  one.isMotionOn === other.isMotionOn && one.palette === other.palette && one.colorMode === other.colorMode;

// Without the server (no connection, expired session) the device's copy stays, and the next change saves
// all three. What the person chose while the answer was on its way stays too, and is saved with the rest. Returns the
// stop.
export const syncPreferences = async (look: PreferencesLook): Promise<() => void> => {
  const before = shownBy(look);
  const saved = await getPreferences().catch(() => null);
  const now = shownBy(look);
  const chosen = <K extends keyof Preferences>(key: K): Preferences[K] =>
    saved && now[key] === before[key] ? saved[key] : now[key];
  if (saved)
    look.apply({ mode: chosen("colorMode"), palette: chosen("palette"), isMotionOn: chosen("isMotionOn") });
  // The last thing the server knows of.
  let known = isSame(now, before) ? shownBy(look) : (saved ?? before);
  return effect(() => {
    const shown = shownBy(look);
    if (isSame(shown, known)) return;
    known = shown;
    void savePreferences(shown).catch(() => undefined);
  });
};
