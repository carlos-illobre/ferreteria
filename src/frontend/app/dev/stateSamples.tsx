// RF-GE-01 RF-GE-02 RF-GE-03 RF-GE-04 RF-GE-05 RF-US-10
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Banner, Button, LoadFailed, showFailure } from "@modules/ui-kit/client/ui/index";
import { mockDelay } from "@lib/dev/mockDelay";
import { loadFailure } from "@modules/ui-kit/client/store/loadFailure";
import { frameAlerts } from "../frame/frameAlerts";

const after = (isSaved: boolean) => async (): Promise<boolean> => {
  await mockDelay(900);
  return isSaved;
};

// The frame's top bands, in their three tones (the frame shows them with frame-states).
export const BannerSample = (): JSX.Element => (
  <div>
    <Banner isShown tone="urgent" icon="wifi-off">
      <b>Sin conexión.</b> Lo que estás cargando queda en pantalla.
    </Banner>
    <Banner isShown tone="success" icon="wifi">
      <b>Volvió la conexión.</b>
    </Banner>
    <Banner
      isShown
      tone="info"
      icon="sparkles"
      action={
        <Button size="sm" variant="primary" icon="refresh-cw">
          Actualizar
        </Button>
      }
    >
      <b>Hay una versión nueva.</b> Lo que estás cargando no se pierde.
    </Banner>
  </div>
);

// «No se pudo cargar»: «Reintentar» fails once (the badge shakes), then the sample starts over.
export const LoadFailedSample = (): JSX.Element => {
  const [isRetrying, setIsRetrying] = useState(false);
  const retry = async (): Promise<void> => {
    setIsRetrying(true);
    await mockDelay(900);
    setIsRetrying(false);
  };
  return <LoadFailed isRetrying={isRetrying} onRetry={() => void retry()} />;
};

// The failure toasts: a save (closable, RF-GE-02) and an action with «Deshacer» (RF-GE-05).
export const FailureToastSample = (): JSX.Element => (
  <div style={{ display: "flex", gap: "var(--s2)", flexWrap: "wrap" }}>
    <Button
      onClick={() =>
        showFailure({
          text: "No se pudo guardar el cliente",
          retriedText: "Se guardó el cliente",
          isClosable: true,
          onRetry: after(true),
        })
      }
    >
      No se pudo guardar
    </Button>
    <Button
      onClick={() =>
        showFailure({
          text: "No se pudo guardar el cobro de $ 95.000",
          retriedText: "Se guardó el cobro de $ 95.000",
          onRetry: after(false),
        })
      }
    >
      Falló un Deshacer (reintentar falla)
    </Button>
  </div>
);

const toggle = (flag: { value: boolean }) => () => (flag.value = !flag.value);

// The frame's states, on the gallery itself: bands, the screen that could not load, the session gate.
export const FrameStatesSample = (): JSX.Element => (
  <div style={{ display: "flex", gap: "var(--s2)", flexWrap: "wrap" }}>
    <Button onClick={toggle(frameAlerts.isOffline)}>Sin conexión / volvió</Button>
    <Button onClick={toggle(frameAlerts.hasNewVersion)}>Versión nueva</Button>
    <Button onClick={() => (loadFailure.value = { error: null, retry: after(true) })}>
      No se pudo cargar
    </Button>
    <Button onClick={toggle(frameAlerts.isSessionExpired)}>Sesión vencida</Button>
  </div>
);
