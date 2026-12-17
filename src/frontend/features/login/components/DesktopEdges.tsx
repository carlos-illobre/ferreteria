// CU-01
// The soft curve at the bottom right and the faint arcs at the top left.
import type { JSX } from "preact";
import { loginCurves } from "./loginCurves";
import styles from "./LoginDesktop.module.css";

export const DesktopEdges = (): JSX.Element => (
  <>
    <svg
      class={`${styles.light} ${styles.end}`}
      viewBox="0 0 1600 1024"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="loginSoft" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" class={styles.s0} />
          <stop offset="1" class={styles.s1} />
        </linearGradient>
      </defs>
      <path class={styles.soft} d={loginCurves.soft} />
    </svg>
    <svg class={styles.corner} viewBox="0 0 700 1024" aria-hidden="true">
      <defs>
        <radialGradient id="loginArc" gradientUnits="userSpaceOnUse" cx="1300" cy="200" r="1500">
          <stop offset=".84" stop-color="#fff" stop-opacity="0" />
          <stop offset=".873" stop-color="#fff" stop-opacity=".05" />
          <stop offset=".874" stop-color="#fff" stop-opacity=".025" />
          <stop offset=".95" stop-color="#fff" stop-opacity=".045" />
          <stop offset=".951" stop-color="#fff" stop-opacity=".015" />
          <stop offset="1" stop-color="#fff" stop-opacity=".03" />
        </radialGradient>
      </defs>
      <rect width="700" height="1024" fill="url(#loginArc)" />
    </svg>
  </>
);
