// RF-US-14: a screen without the frame (Ingreso, Privacidad) in the public demo: the demo's band on top and the
// screen in the space left under it. Any other build shows the screen as it is.
import type { ComponentChildren, JSX } from "preact";
import { publicDemo } from "@features/login/publicDemo";
import { PublicDemoBanner } from "./PublicDemoBanner";
import styles from "./PublicDemoStage.module.css";

export interface PublicDemoStageProps {
  children: ComponentChildren;
}

export const PublicDemoStage = ({ children }: PublicDemoStageProps): JSX.Element =>
  publicDemo.isOn() ? (
    <div class={styles.page}>
      <PublicDemoBanner />
      <div class={styles.stage}>{children}</div>
    </div>
  ) : (
    <>{children}</>
  );
