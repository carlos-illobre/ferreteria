import type { JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Tile.module.css";

export interface TileProps {
  icon: IconName;
  tone?: "brand" | "muted" | "action";
  iconSize?: "m" | "l";
  class?: string | undefined;
}

// An icon in a rounded square (docs/ux/maqueta/kit/kit.css .tile).
export const Tile = ({
  icon,
  tone = "brand",
  iconSize = "m",
  class: className = "",
}: TileProps): JSX.Element => (
  <span class={`${styles.tile} ${styles[tone]} ${className}`}>
    <Icon name={icon} size={iconSize} />
  </span>
);
