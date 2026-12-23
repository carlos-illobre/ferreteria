// RF-GE-01
import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";
import { loadFailure } from "@modules/ui-kit/client/store/loadFailure";
import { LoadFailed } from "@modules/ui-kit/client/ui/index";
import { frameAlerts } from "./frameAlerts";

export interface ScreenLoadFailedProps {
  children: ComponentChildren;
}

// RF-GE-01: in one place for every screen, «No se pudo cargar» with «Reintentar» instead of the screen;
// once it loads, the screen comes back (and enters as usual).
export const ScreenLoadFailed = ({ children }: ScreenLoadFailedProps): JSX.Element => {
  const [isRetrying, setIsRetrying] = useState(false);
  // The frame mounts it again for each screen: what failed on the one before is dropped before it is read.
  useState(() => (loadFailure.value = null));
  const retry = frameAlerts.loadRetry.value;
  if (!retry) return <>{children}</>;
  const onRetry = async (): Promise<void> => {
    setIsRetrying(true);
    const isLoaded = await retry();
    setIsRetrying(false);
    if (isLoaded) loadFailure.value = null;
  };
  return <LoadFailed isRetrying={isRetrying} onRetry={() => void onRetry()} />;
};
