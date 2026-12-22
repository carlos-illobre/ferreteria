// Light/dark mode, palette and motion (ADR-0007): attributes on <html>, chosen values remembered.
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

export type ColorMode = "light" | "dark";

const MODE_KEY = "ui-mode";
const PALETTE_KEY = "ui-palette";
const MOTION_KEY = "ui-motion";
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

// The mode the user picked with the sun and moon; null while the page follows the device.
const chosenMode = signal<ColorMode | null>(storedMode());
const mode = signal<ColorMode>(chosenMode.value ?? systemMode());
const palette = signal<PaletteId>(storedPalette());
const isMotionOn = signal(localValue.read(MOTION_KEY) !== "off");
paintMode(mode.value);
paintPalette(palette.value);
paintMotion(isMotionOn.value);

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

const chooseMode = (value: ColorMode | null): void => {
  const shown = keepMode(value);
  if (shown !== mode.value) swapMode(shown);
};

const keepPalette = (value: PaletteId): void => {
  palette.value = value;
  localValue.write(PALETTE_KEY, value);
};

export interface ThemeChoice {
  // null: follow the device.
  mode: ColorMode | null;
  palette: PaletteId;
  isMotionOn: boolean;
}

export const theme = {
  mode,
  chosenMode,
  palette,
  isMotionOn,
  toggleMode: (): void => chooseMode(mode.value === "dark" ? "light" : "dark"),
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
  // All three at once, chosen elsewhere (the user's on another device): remembered here as well. Mode and palette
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
  },
};
