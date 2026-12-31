// Tests only: the theme that syncPreferences follows, without a page.
import { signal } from "@preact/signals";
import { vi } from "vitest";
import type { PreferencesLook } from "./syncPreferences";

export const fakeLook = (): PreferencesLook => {
  const look = {
    chosenMode: signal<"light" | "dark" | null>(null),
    palette: signal<"lavender" | "clay" | "steel" | "forest">("lavender"),
    isMotionOn: signal(true),
    isLargeText: signal(false),
    apply: vi.fn(
      (choice: {
        mode: "light" | "dark" | null;
        palette: typeof look.palette.value;
        isMotionOn: boolean;
        isLargeText: boolean;
      }) => {
        look.chosenMode.value = choice.mode;
        look.palette.value = choice.palette;
        look.isMotionOn.value = choice.isMotionOn;
        look.isLargeText.value = choice.isLargeText;
      },
    ),
  };
  return look;
};
