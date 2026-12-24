// A screen without the frame (Ingreso, Privacidad) with a band on top: the public demo's (RF-US-14) or the
// installation's (RF-CF-21), once this device heard it; the screen in the space left under it. Otherwise the screen
// as it is.
import type { ComponentChildren, JSX } from "preact";
import { publicDemo } from "@features/login/publicDemo";
import { environment } from "../environment";
import { EnvironmentBanner } from "./EnvironmentBanner";
import { PublicDemoBanner } from "./PublicDemoBanner";
import styles from "./BandStage.module.css";

export interface BandStageProps {
  children: ComponentChildren;
}

export const BandStage = ({ children }: BandStageProps): JSX.Element =>
  publicDemo.isOn() || (environment.band.value ?? "usual") !== "usual" ? (
    <div class={styles.page}>
      <PublicDemoBanner />
      <EnvironmentBanner />
      <div class={styles.stage}>{children}</div>
    </div>
  ) : (
    <>{children}</>
  );
