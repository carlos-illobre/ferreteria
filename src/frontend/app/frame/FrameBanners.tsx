// The bands at the top of the frame, over the header (desktop) or the whole screen (phone): the public demo's
// (RF-US-14), the installation's (RF-CF-21), the connection and a new version. The kit's frame measures them
// (--frame-bands).
import type { JSX } from "preact";
import { isTopPage } from "@lib/frame/isTopPage";
import { Banner, Button } from "@modules/ui-kit/client/ui/index";
import { frameAlerts } from "./frameAlerts";
import { EnvironmentBanner } from "./EnvironmentBanner";
import { ConnectionBanner } from "./ConnectionBanner";
import { LazyOfflineBand } from "./LazyOfflineBand";
import { PublicDemoBanner } from "./PublicDemoBanner";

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
    {import.meta.env.VITE_OFFLINE === "1" && isTopPage() ? <LazyOfflineBand /> : <ConnectionBanner />}
    <VersionBanner />
  </>
);
