// RF-CF-01, ADR-0031 §7: the look follows the user, not the device. When the app starts, the preferences saved
// on the server replace the device's copy (which drew the first frame); from then on, each change is saved. The
// mode is saved only once the user picked it with the sun and moon (null: follow each device's system).
import { effect } from "@preact/signals";
import type { theme } from "@modules/ui-kit/client/theme/theme";
import type { Preferences } from "@shared/settings/types";
import { getPreferences, savePreferences } from "./api";

// ui-kit/client/theme's theme, passed in so this runs without a page.
export type PreferencesLook = Pick<
  typeof theme,
  "chosenMode" | "palette" | "isMotionOn" | "isLargeText" | "apply"
>;

// Preferences with every choice in them.
type Shown = Preferences & { isLargeText: boolean };

const shownBy = (look: PreferencesLook): Shown => ({
  isMotionOn: look.isMotionOn.value,
  palette: look.palette.value,
  colorMode: look.chosenMode.value,
  isLargeText: look.isLargeText.value,
});

const keys = ["isMotionOn", "palette", "colorMode", "isLargeText"] as const;
const isSame = (one: Shown, other: Shown): boolean => keys.every((key) => one[key] === other[key]);

// What the server says; of the large text, this device's if it says nothing.
const savedOver = async (before: Shown): Promise<Shown | null> => {
  const answer = await getPreferences().catch(() => null);
  return answer && { ...answer, isLargeText: answer.isLargeText ?? before.isLargeText };
};

// Without the server (no connection, expired session) the device's copy stays, and the next change saves
// all of them. What the person chose while the answer was on its way stays too, and is saved with the rest. Returns the
// stop.
export const syncPreferences = async (look: PreferencesLook): Promise<() => void> => {
  const before = shownBy(look);
  const saved = await savedOver(before);
  const now = shownBy(look);
  const chosen = <K extends keyof Shown>(key: K): Shown[K] =>
    saved && now[key] === before[key] ? saved[key] : now[key];
  if (saved)
    look.apply({
      mode: chosen("colorMode"),
      palette: chosen("palette"),
      isMotionOn: chosen("isMotionOn"),
      isLargeText: chosen("isLargeText"),
    });
  // The last thing the server knows of.
  let known = isSame(now, before) ? shownBy(look) : (saved ?? before);
  return effect(() => {
    const shown = shownBy(look);
    if (isSame(shown, known)) return;
    known = shown;
    void savePreferences(shown).catch(() => undefined);
  });
};
