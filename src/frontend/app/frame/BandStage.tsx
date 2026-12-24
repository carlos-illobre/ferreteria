// A screen without the frame (Ingreso, Privacidad) with a band on top: the public demo's (RF-US-14) or the
// installation's (RF-CF-21, S7 UI-5), also without a session; the screen in the space left under it. A device that
// never knew the installation shows none of them until the server says it (S7 UI-1): never as the shop's real one.
import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";
import { LoadFailed } from "@modules/ui-kit/client/ui/index";
import { publicDemo } from "@features/login/publicDemo";
import { environment } from "../environment";
import { EnvironmentBanner } from "./EnvironmentBanner";
import { PublicDemoBanner } from "./PublicDemoBanner";
import styles from "./BandStage.module.css";

export interface BandStageProps {
  children: ComponentChildren;
}

const NotKnown = (): JSX.Element | null => {
  const [isRetrying, setIsRetrying] = useState(false);
  if (!environment.isAsked.value) return null;
  const retry = async (): Promise<void> => {
    setIsRetrying(true);
    await environment.ask();
    setIsRetrying(false);
  };
  return (
    <div class={styles.notKnown}>
      <LoadFailed
        isRetrying={isRetrying}
        onRetry={() => void retry()}
        text="Este dispositivo necesita conexión una vez para empezar."
      />
    </div>
  );
};

export const BandStage = ({ children }: BandStageProps): JSX.Element => {
  const band = environment.band.value;
  if (band === null && !publicDemo.isOn()) return <NotKnown />;
  if (!publicDemo.isOn() && band === "usual") return <>{children}</>;
  return (
    <div class={styles.page}>
      <PublicDemoBanner />
      <EnvironmentBanner />
      <div class={styles.stage}>{children}</div>
    </div>
  );
};
