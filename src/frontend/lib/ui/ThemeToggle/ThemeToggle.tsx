import type { JSX } from "preact";
import { theme } from "../../theme/theme";
import { CircleButton } from "../CircleButton/CircleButton";
import { Icon } from "../Icon/Icon";
import styles from "./ThemeToggle.module.css";

export interface ThemeToggleProps {
  darkLabel?: string;
  lightLabel?: string;
  // circle: the header's round button. solid and glass: the entry's bigger one (44 px), on the light
  // side of the computer or as glass over the phone's dark scene; the screen places it with `class`.
  // Replaces features/login/components/ModeButton.tsx (look "solid" / "glass", label «Cambiar el
  // modo», class with its position: top 12 right 24 on the computer, fixed top 12 right 14 on the phone).
  look?: "circle" | "solid" | "glass";
  // One label whatever the mode (instead of darkLabel / lightLabel).
  label?: string | undefined;
  class?: string | undefined;
}

const Icons = (): JSX.Element => (
  <>
    <span class={`${styles.ico} ${styles.sun}`}>
      <Icon name="sun" />
    </span>
    <span class={`${styles.ico} ${styles.moon}`}>
      <Icon name="moon" />
    </span>
  </>
);

const labelOf = ({ label, darkLabel = "Modo oscuro", lightLabel = "Modo claro" }: ThemeToggleProps): string =>
  label ?? (theme.mode.value === "dark" ? lightLabel : darkLabel);

// The sun and the moon: switches light and dark mode with a fade.
export const ThemeToggle = (props: ThemeToggleProps): JSX.Element => {
  const look = props.look ?? "circle";
  if (look === "circle")
    return (
      <CircleButton label={labelOf(props)} class={props.class} onClick={theme.toggleMode}>
        <Icons />
      </CircleButton>
    );
  return (
    <button
      type="button"
      class={`${styles.mode} ${styles[look]} ${props.class ?? ""}`}
      aria-label={labelOf(props)}
      onClick={theme.toggleMode}
    >
      <Icons />
    </button>
  );
};
