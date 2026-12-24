// RF-CF-21 CU-23: the band of preproduction, on every screen while the server says the installation is preproduction,
// so nobody takes it for the shop's real one (shorter on the phone, to fit in one line). It cannot be closed.
// Any other installation renders nothing.
import type { JSX } from "preact";
import { Banner, useViewport } from "@modules/ui-kit/client/ui/index";
import { session } from "../session";

export const PreproductionBanner = (): JSX.Element | null =>
  session.isPreproduction ? (
    <Banner isShown tone="info" icon="triangle-alert">
      {useViewport().isPhone.value ? (
        <>
          <b>Preproducción:</b> una copia para probar
        </>
      ) : (
        <>
          <b>Preproducción:</b> es una copia para probar; lo que hagas acá no cambia los datos del negocio.
        </>
      )}
    </Banner>
  ) : null;
