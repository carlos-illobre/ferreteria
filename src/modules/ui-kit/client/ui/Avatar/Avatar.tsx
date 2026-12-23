// A person's initials in a circle.
import type { JSX } from "preact";
import styles from "./Avatar.module.css";

export interface AvatarProps {
  initials: string;
  size?: "md" | "lg";
  class?: string | undefined;
}

export const Avatar = ({ initials, size = "md", class: className = "" }: AvatarProps): JSX.Element => (
  <span class={`${styles.avatar} ${size === "lg" ? styles.lg : ""} ${className}`}>{initials}</span>
);
