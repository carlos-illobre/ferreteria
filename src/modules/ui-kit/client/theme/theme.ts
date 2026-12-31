// Light/dark mode, palette, motion and large text (ADR-0007, RF-CF-28): attributes on <html>, chosen values remembered.
import { signal } from "@preact/signals";
import { localValue } from "../storage/localValue";
import { fade } from "./fade";
import { palettes, type PaletteId } from "./palettes";
import "./fonts.css";
import "./base.css";
import "./tokens.css";
import "./dark.css";
import "./palettes/clay.css";
import "./palettes/steel.css";
import "./palettes/forest.css";
import "./swatches.css";
import "./motion.css";
import "./largeText.css";

export type ColorMode = "light" | "dark";

const MODE_KEY = "ui-mode";
const PALETTE_KEY = "ui-palette";
const MOTION_KEY = "ui-motion";
const TEXT_KEY = "ui-text";
const root = document.documentElement;
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

const storedMode = (): ColorMode | null => {
  const value = localValue.read(MODE_KEY);
  return value === "light" || value === "dark" ? value : null;
};
const systemMode = (): ColorMode => (systemDark.matches ? "dark" : "light");
const storedPalette = (): PaletteId =>
  palettes.find(({ id }) => id === localValue.read(PALETTE_KEY))?.id ?? "lavender";

const paintMode = (value: ColorMode): void => {
  root.dataset["theme"] = value;
};
const paintPalette = (value: PaletteId): void => {
  if (value === "lavender") delete root.dataset["palette"];
  else root.dataset["palette"] = value;
};
const paintMotion = (isOn: boolean): void => {
  if (isOn) delete root.dataset["motion"];
  else root.dataset["motion"] = "off";
};
// The stylesheet applies it only on the computer (largeText.css).
const paintText = (isLarge: boolean): void => {
  if (isLarge) root.dataset["text"] = "large";
  else delete root.dataset["text"];
};

// The mode the user picked with the sun and moon; null while the page follows the device.
const chosenMode = signal<ColorMode | null>(storedMode());
const mode = signal<ColorMode>(chosenMode.value ?? systemMode());
const palette = signal<PaletteId>(storedPalette());
const isMotionOn = signal(localValue.read(MOTION_KEY) !== "off");
const isLargeText = signal(localValue.read(TEXT_KEY) === "large");
paintMode(mode.value);
paintPalette(palette.value);
paintMotion(isMotionOn.value);
paintText(isLargeText.value);

const swapMode = (value: ColorMode): void => {
  mode.value = value;
  fade(() => paintMode(value));
};

// Remembers the mode the user picked (null: follow the device) and returns the one to show.
const keepMode = (value: ColorMode | null): ColorMode => {
  chosenMode.value = value;
  localValue.write(MODE_KEY, value);
  return value ?? systemMode();
};

// Until the user picks a mode with the sun and moon, the page follows the device.
systemDark.addEventListener("change", () => {
  if (!chosenMode.value) swapMode(systemMode());
});

const keepPalette = (value: PaletteId): void => {
  palette.value = value;
  localValue.write(PALETTE_KEY, value);
};

export interface ThemeChoice {
  // null: follow the device.
  mode: ColorMode | null;
  palette: PaletteId;
  isMotionOn: boolean;
  isLargeText: boolean;
}

export const theme = {
  mode,
  chosenMode,
  palette,
  isMotionOn,
  isLargeText,
  // The sun and moon always pick the mode not shown.
  toggleMode: (): void => swapMode(keepMode(mode.value === "dark" ? "light" : "dark")),
  setPalette: (value: PaletteId): void => {
    if (value === palette.value) return;
    keepPalette(value);
    fade(() => paintPalette(value));
  },
  setMotion: (isOn: boolean): void => {
    isMotionOn.value = isOn;
    localValue.write(MOTION_KEY, isOn ? "on" : "off");
    paintMotion(isOn);
  },
  // RF-CF-28: «Letra grande».
  setLargeText: (isLarge: boolean): void => {
    isLargeText.value = isLarge;
    localValue.write(TEXT_KEY, isLarge ? "large" : "normal");
    paintText(isLarge);
  },
  // All of it at once, chosen elsewhere (the user's on another device): remembered here as well. Mode and palette
  // in one fade: two, one right after the other, left a gap between them where a click looked possible and the
  // second fade took it (a View Transition catches every click while it runs).
  apply: (choice: ThemeChoice): void => {
    const shown = keepMode(choice.mode);
    const isNew = shown !== mode.value || choice.palette !== palette.value;
    mode.value = shown;
    if (choice.palette !== palette.value) keepPalette(choice.palette);
    if (isNew)
      fade(() => {
        paintMode(shown);
        paintPalette(choice.palette);
      });
    theme.setMotion(choice.isMotionOn);
    theme.setLargeText(choice.isLargeText);
  },
};
