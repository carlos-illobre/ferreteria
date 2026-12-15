import type { JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Tile.module.css";

export interface TileProps {
  icon: IconName;
  tone?: "brand" | "muted" | "action" | "danger" | "urgent" | "success";
  // Default md (40 px); lg (44 px, the head of a side panel) goes with iconSize l.
  size?: "md" | "lg";
  iconSize?: "m" | "l";
  class?: string | undefined;
}

// An icon in a rounded square (docs/ux/maqueta/kit/kit.css .tile).
export const Tile = ({
  icon,
  tone = "brand",
  size,
  iconSize = "m",
  class: className = "",
}: TileProps): JSX.Element => (
  <span class={`${styles.tile} ${styles[tone]} ${size === "lg" ? styles.lg : ""} ${className}`}>
    <Icon name={icon} size={iconSize} />
  </span>
);
