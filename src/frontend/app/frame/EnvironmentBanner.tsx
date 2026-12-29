// RF-CF-21 CU-23 (S7 SRV-1): the band of the installation, on every screen, so nobody takes it for the shop's real
// one: preproduction's, and one of its own when the server names an environment it does not know (shorter on the
// phone, to fit in one line). It cannot be closed. Production and tests render nothing.
import type { ComponentChildren, JSX } from "preact";
import { Banner, useViewport } from "@modules/ui-kit/client/ui/index";
import { environment } from "../environment";

const Texts = ({
  phone,
  computer,
}: {
  phone: ComponentChildren;
  computer: ComponentChildren;
}): JSX.Element => <>{useViewport().isPhone.value ? phone : computer}</>;

export const EnvironmentBanner = (): JSX.Element | null => {
  const band = environment.band.value;
  if (band === "preproduction")
    return (
      <Banner isShown tone="info" icon="triangle-alert">
        <Texts
          phone={
            <>
              <b>Preproducción:</b> una copia para probar
            </>
          }
          computer={
            <>
              <b>Preproducción:</b> es una copia para probar; lo que hagas acá no cambia los datos del
              negocio.
            </>
          }
        />
      </Banner>
    );
  if (band !== "unknown") return null;
  return (
    <Banner isShown tone="urgent" icon="triangle-alert">
      <Texts
        phone={
          <>
            <b>Atención:</b> no se sabe si es la del negocio
          </>
        }
        computer={
          <>
            <b>Atención:</b> no se sabe si esta es la del negocio o una copia para probar. Avisale a un
            SuperAdministrador.
          </>
        }
      />
    </Banner>
  );
};
