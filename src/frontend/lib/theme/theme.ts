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

const mode = signal<ColorMode>(storedMode() ?? systemMode());
const palette = signal<PaletteId>(storedPalette());
const isMotionOn = signal(localValue.read(MOTION_KEY) !== "off");
paintMode(mode.value);
paintPalette(palette.value);
paintMotion(isMotionOn.value);

const swapMode = (value: ColorMode): void => {
  mode.value = value;
  fade(() => paintMode(value));
};

// Until the user picks a mode with the sun and moon, the page follows the device.
systemDark.addEventListener("change", () => {
  if (!storedMode()) swapMode(systemMode());
});

export interface ThemeChoice {
  mode: ColorMode;
  palette: PaletteId;
  isMotionOn: boolean;
}

// Light/dark mode, palette and motion (ADR-0007): attributes on <html>, chosen values remembered.
export const theme = {
  mode,
  palette,
  isMotionOn,
  toggleMode: (): void => {
    const value = mode.value === "dark" ? "light" : "dark";
    localValue.write(MODE_KEY, value);
    swapMode(value);
  },
  setPalette: (value: PaletteId): void => {
    if (value === palette.value) return;
    palette.value = value;
    localValue.write(PALETTE_KEY, value);
    fade(() => paintPalette(value));
  },
  setMotion: (isOn: boolean): void => {
    isMotionOn.value = isOn;
    localValue.write(MOTION_KEY, isOn ? "on" : "off");
    paintMotion(isOn);
  },
  // All three at once, chosen elsewhere (the user's on another device): remembered here as well.
  apply: (choice: ThemeChoice): void => {
    localValue.write(MODE_KEY, choice.mode);
    if (choice.mode !== mode.value) swapMode(choice.mode);
    theme.setPalette(choice.palette);
    theme.setMotion(choice.isMotionOn);
  },
};
