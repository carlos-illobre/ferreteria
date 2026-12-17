// ADR-0013: an icon of the app's set.
import type { JSX } from "preact";
import { iconPaths } from "./iconPaths";
import styles from "./Icon.module.css";

export type IconName = keyof typeof iconPaths;

export interface IconProps {
  name: IconName;
  size?: "s" | "m" | "l" | "xl";
  class?: string | undefined;
}

export const Icon = ({ name, size = "m", class: className = "" }: IconProps): JSX.Element => (
  <svg
    class={`${styles[size]} ${className}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: iconPaths[name] }}
  />
);
