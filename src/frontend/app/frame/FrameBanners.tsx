// The bands at the top of the frame, over the header (desktop) or the whole screen (phone): the public demo's
// (RF-US-14), the installation's (RF-CF-21), the connection and a new version. Their height is published as
// --frame-bands, so the layers that cover the screen (a phone's page, the side panel, the gate) start under them
// and the bands stay in sight (S7 UI-2, UI-6).
import type { JSX, RefObject } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Banner, Button } from "@modules/ui-kit/client/ui/index";
import { frameAlerts } from "./frameAlerts";
import { EnvironmentBanner } from "./EnvironmentBanner";
import { PublicDemoBanner } from "./PublicDemoBanner";
import styles from "./FrameBanners.module.css";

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

// The browser tells each change of size (a band opening or closing, the window): no polling.
const usePublishedHeight = (bands: RefObject<HTMLDivElement | null>): void => {
  useEffect(() => {
    const element = bands.current;
    if (!element) return;
    const root = document.documentElement.style;
    const observer = new ResizeObserver(() =>
      root.setProperty("--frame-bands", `${element.getBoundingClientRect().height}px`),
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.removeProperty("--frame-bands");
    };
  }, [bands]);
};

export const FrameBanners = (): JSX.Element => {
  const bands = useRef<HTMLDivElement>(null);
  usePublishedHeight(bands);
  return (
    <div ref={bands} class={styles.bands}>
      <PublicDemoBanner />
      <EnvironmentBanner />
      <ConnectionBanner />
      <VersionBanner />
    </div>
  );
};
