import type { JSX } from "preact";
import styles from "./Skeleton.module.css";

export interface SkeletonProps {
  // CSS lengths; the width defaults to the whole line.
  width?: string;
  height?: string;
  class?: string | undefined;
}

// The grey shape of what is still loading, with a light that runs across it
// (docs/ux/maqueta/kit/kit.css .skeleton).
export const Skeleton = ({ width, height = "16px", class: className = "" }: SkeletonProps): JSX.Element => (
  <div class={`${styles.skeleton} ${className}`} style={{ width, height }} aria-hidden="true" />
);
