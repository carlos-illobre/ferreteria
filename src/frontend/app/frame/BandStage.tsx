// A screen without the frame (Ingreso, Privacidad) with a band on top: the public demo's (RF-US-14) or the
// installation's (RF-CF-21, S7 UI-5), also without a session; the screen in the space left under it. A device that
// never knew the installation shows none of them until the server says it (S7 UI-1): never as the shop's real one.
import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";
import { LoadFailed } from "@modules/ui-kit/client/ui/index";
import { publicDemo } from "@features/login/publicDemo";
import type { Installation } from "@shared/login/types";
import { environment } from "../environment";
import { EnvironmentBanner } from "./EnvironmentBanner";
import { LazyEntryOfflineBand } from "./LazyEntryOfflineBand";
import { PublicDemoBanner } from "./PublicDemoBanner";
import styles from "./BandStage.module.css";

export interface BandStageProps {
  children: ComponentChildren;
  // Ingreso, and not another screen without a frame.
  isEntry: boolean;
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

const hasOffline = import.meta.env.VITE_OFFLINE === "1";
// With no band to come, the screen alone; one that may come later must not open the screen again.
const isBare = (band: Installation | null): boolean => !hasOffline && !publicDemo.isOn() && band === "usual";

const OfflineOf = ({ isEntry }: { isEntry: boolean }): JSX.Element | null =>
  hasOffline && isEntry ? <LazyEntryOfflineBand /> : null;

export const BandStage = ({ children, isEntry }: BandStageProps): JSX.Element => {
  const band = environment.band.value;
  if (band === null && !publicDemo.isOn()) return <NotKnown />;
  if (isBare(band)) return <>{children}</>;
  return (
    <div class={styles.page}>
      <PublicDemoBanner />
      <EnvironmentBanner />
      <OfflineOf isEntry={isEntry} />
      <div class={styles.stage}>{children}</div>
    </div>
  );
};
