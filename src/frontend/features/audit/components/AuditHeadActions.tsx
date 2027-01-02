// P-21 RF-AU-13 RF-AU-15 RF-AU-16: «Cuánto se guarda» and «Revisar el registro» among the header's buttons, with a «?»
// on what each does.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { HeadActions } from "@modules/ui-kit/client/ui/index";
import { AuditKeepingWindow } from "./AuditKeepingWindow";
import { ChainCheckDialog } from "./ChainCheckDialog";

export const AuditHeadActions = (): JSX.Element => {
  const [open, setOpen] = useState<"keeping" | "check" | null>(null);
  const close = (): void => setOpen(null);
  return (
    <>
      <HeadActions
        actions={[
          {
            label: "Cuánto se guarda",
            icon: "calendar-clock",
            help: "Los años que se guarda la actividad, que después se borra sola, y cada cuántos días se revisa el registro. Bajar los años rige a los 7 días: hasta entonces se puede volver atrás.",
            onClick: () => setOpen("keeping"),
          },
          {
            label: "Revisar el registro",
            icon: "shield-check",
            help: "Revisa que nadie haya cambiado ni borrado ninguna entrada por fuera de la aplicación. Se revisa también solo, cada algunos días.",
            onClick: () => setOpen("check"),
          },
        ]}
      />
      {open === "keeping" && <AuditKeepingWindow onClose={close} />}
      {open === "check" && <ChainCheckDialog onClose={close} />}
    </>
  );
};
