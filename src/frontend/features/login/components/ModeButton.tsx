import type { JSX } from "preact";
import { theme } from "@lib/theme/theme";
import { Icon } from "@lib/ui/index";
import styles from "./ModeButton.module.css";

export interface ModeButtonProps {
  // On the light side of the computer, or as glass over the phone's dark scene.
  look: "light" | "glass";
}

// lineamientos [OK]: the sun and the moon at the top right of the entry, as on every screen.
export const ModeButton = ({ look }: ModeButtonProps): JSX.Element => (
  <button
    type="button"
    class={`${styles.mode} ${styles[look]}`}
    aria-label="Cambiar el modo"
    onClick={theme.toggleMode}
  >
    <Icon name="sun" class={`${styles.icon} ${styles.sun}`} />
    <Icon name="moon" class={`${styles.icon} ${styles.moon}`} />
  </button>
);
