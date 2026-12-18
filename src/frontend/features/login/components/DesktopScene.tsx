// CU-01
// The dark scene with its curve, the shop's photo, the light side and the phone on the table.
import type { JSX } from "preact";
import { DemoPhone } from "../demo/DemoPhone";
import { loginCurves } from "./loginCurves";
import styles from "./LoginDesktop.module.css";

// The light side: the veil over the photo and its gradient.
const LightSide = (): JSX.Element => (
  <svg
    class={`${styles.layer} ${styles.light}`}
    viewBox="0 0 1600 1024"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="loginLight" gradientUnits="userSpaceOnUse" x1="885.4" y1="0" x2="1979.2" y2="1024">
        <stop offset="0" class={styles.k0} />
        <stop offset="1" class={styles.k1} />
      </linearGradient>
    </defs>
    <path class={styles.veil} d={loginCurves.veil} />
    <path class={styles.base} d={loginCurves.light} />
  </svg>
);

export const DesktopScene = (): JSX.Element => (
  <div class={styles.mid}>
    <div class={`${styles.layer} ${styles.photo}`} aria-hidden="true" />
    <svg class={styles.scene} viewBox="-2400 0 4000 1024" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="loginScene" gradientUnits="userSpaceOnUse" x1="0" y1="1024" x2="937" y2="484">
          <stop offset="0" class={styles.e0} />
          <stop offset=".5" class={styles.em} />
          <stop offset="1" class={styles.e1} />
        </linearGradient>
        <linearGradient id="loginBand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" class={styles.b0} />
          <stop offset=".3" class={styles.b1} />
        </linearGradient>
      </defs>
      <path class={styles.band} d={loginCurves.band} />
      <path class={styles.solid} d={loginCurves.scene} />
    </svg>
    <LightSide />
    <DemoPhone />
  </div>
);
