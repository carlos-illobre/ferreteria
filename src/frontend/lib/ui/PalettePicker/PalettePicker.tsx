// One mini card per palette (background, card, text, selected and action); a tap changes it at once.
import type { JSX } from "preact";
import { palettes, type Palette } from "@modules/ui-kit/client/theme/palettes";
import { theme } from "@modules/ui-kit/client/theme/theme";
import styles from "./PalettePicker.module.css";

export interface PalettePickerProps {
  label?: string;
}

// Arrow keys move the choice, like any radio group.
const onKeyDown = (event: KeyboardEvent): void => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
  if (!step) return;
  event.preventDefault();
  const index = palettes.findIndex(({ id }) => id === theme.palette.value);
  const next = palettes[(index + step + palettes.length) % palettes.length];
  if (next) theme.setPalette(next.id);
  (event.currentTarget as HTMLElement).querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
};

// Each swatch paints its palette with the --swatch-<id>-* tokens of the current mode.
const swatchVars = (id: string): Record<string, string> =>
  Object.fromEntries(
    ["bg", "card", "border", "ink", "text", "brand", "act"].map((part) => [
      `--s-${part}`,
      `var(--swatch-${id}-${part})`,
    ]),
  );

const Swatch = ({ palette, isOn }: { palette: Palette; isOn: boolean }): JSX.Element => (
  <button
    type="button"
    role="radio"
    class={styles.sw}
    style={swatchVars(palette.id)}
    aria-checked={isOn}
    tabIndex={isOn ? 0 : -1}
    onClick={() => theme.setPalette(palette.id)}
  >
    <span class={styles.mini} aria-hidden="true">
      <span class={styles.card}>
        <i class={styles.l1} />
        <i class={styles.l2} />
        <span class={styles.row}>
          <i class={styles.sel} />
          <i class={styles.act} />
        </span>
      </span>
      <span class={styles.check}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </span>
    </span>
    <span>{palette.name}</span>
  </button>
);

export const PalettePicker = ({ label = "Colores" }: PalettePickerProps): JSX.Element => (
  <div class={styles.pick} role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
    {palettes.map((palette) => (
      <Swatch key={palette.id} palette={palette} isOn={palette.id === theme.palette.value} />
    ))}
  </div>
);
