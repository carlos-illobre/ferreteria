import type { JSX } from "preact";
import { theme } from "../../theme/theme";
import { CircleButton } from "../CircleButton/CircleButton";
import { Icon } from "../Icon/Icon";
import styles from "./ThemeToggle.module.css";

export interface ThemeToggleProps {
  darkLabel?: string;
  lightLabel?: string;
}

// The sun and the moon: switches light and dark mode with a fade.
export const ThemeToggle = ({
  darkLabel = "Modo oscuro",
  lightLabel = "Modo claro",
}: ThemeToggleProps): JSX.Element => (
  <CircleButton label={theme.mode.value === "dark" ? lightLabel : darkLabel} onClick={theme.toggleMode}>
    <span class={`${styles.ico} ${styles.sun}`}>
      <Icon name="sun" />
    </span>
    <span class={`${styles.ico} ${styles.moon}`}>
      <Icon name="moon" />
    </span>
  </CircleButton>
);
