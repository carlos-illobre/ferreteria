// A screen without the frame (Ingreso, Privacidad) with a band: the public demo's (RF-US-14) or, signed in,
// preproduction's (RF-CF-21) on top, and the screen in the space left under it. Otherwise the screen as it is.
import type { ComponentChildren, JSX } from "preact";
import { publicDemo } from "@features/login/publicDemo";
import { session } from "../session";
import { PreproductionBanner } from "./PreproductionBanner";
import { PublicDemoBanner } from "./PublicDemoBanner";
import styles from "./BandStage.module.css";

export interface BandStageProps {
  children: ComponentChildren;
}

export const BandStage = ({ children }: BandStageProps): JSX.Element =>
  publicDemo.isOn() || session.isPreproduction ? (
    <div class={styles.page}>
      <PublicDemoBanner />
      <PreproductionBanner />
      <div class={styles.stage}>{children}</div>
    </div>
  ) : (
    <>{children}</>
  );
