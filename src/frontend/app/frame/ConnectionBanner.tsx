// RF-GE-03: the band of the connection, on every screen.
import type { JSX } from "preact";
import { Banner } from "@modules/ui-kit/client/ui/index";
import { frameAlerts } from "./frameAlerts";
import { useBackOnline } from "./useBackOnline";

// RF-GE-03: fixed at the top while there is no connection; what is being loaded stays on screen.
export const ConnectionBanner = (): JSX.Element => {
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
