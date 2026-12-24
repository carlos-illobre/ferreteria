// The bands at the top of the frame, over the header (desktop) or the whole screen (phone): the public demo's
// (RF-US-14), the installation's (RF-CF-21), the connection and a new version. The kit's frame measures them
// (--frame-bands).
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Banner, Button } from "@modules/ui-kit/client/ui/index";
import { frameAlerts } from "./frameAlerts";
import { EnvironmentBanner } from "./EnvironmentBanner";
import { PublicDemoBanner } from "./PublicDemoBanner";

const BACK_MS = 2600;

// True for a moment after the connection comes back: the band turns green before it closes.
const useBackOnline = (isOffline: boolean): boolean => {
  const [isBack, setIsBack] = useState(false);
  const wasOffline = useRef(isOffline);
  useEffect(() => {
    const isBackNow = wasOffline.current && !isOffline;
    wasOffline.current = isOffline;
    if (!isBackNow) return setIsBack(false);
    setIsBack(true);
    const timer = setTimeout(() => setIsBack(false), BACK_MS);
    return () => clearTimeout(timer);
  }, [isOffline]);
  return isBack;
};

// RF-GE-03: fixed at the top while there is no connection; what is being loaded stays on screen.
const ConnectionBanner = (): JSX.Element => {
  const isOffline = frameAlerts.isOffline.value;
  const isBack = useBackOnline(isOffline);
  return (
    <Banner
      isShown={isOffline || isBack}
      tone={isOffline ? "urgent" : "success"}
      icon={isOffline ? "wifi-off" : "wifi"}
    >
      {isOffline ? (
        <>
          <b>Sin conexión.</b> Lo que estás cargando queda en pantalla.
        </>
      ) : (
        <b>Volvió la conexión.</b>
      )}
    </Banner>
  );
};

// RF-GE-04: the server no longer takes this version; «Actualizar» reloads. Keeping the sale in progress is Vender's.
const VersionBanner = (): JSX.Element => (
  <Banner
    isShown={frameAlerts.hasNewVersion.value}
    tone="info"
    icon="sparkles"
    action={
      <Button size="sm" variant="primary" icon="refresh-cw" onClick={() => location.reload()}>
        Actualizar
      </Button>
    }
  >
    <b>Hay una versión nueva.</b> Lo que estás cargando no se pierde.
  </Banner>
);

export const FrameBanners = (): JSX.Element => (
  <>
    <PublicDemoBanner />
    <EnvironmentBanner />
    <ConnectionBanner />
    <VersionBanner />
  </>
);
