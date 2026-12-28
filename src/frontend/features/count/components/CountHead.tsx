// CU-11 RF-IN-08 RF-IN-12 RF-US-22
import type { JSX } from "preact";
import { HeadActions } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { useCount } from "../useCount";

// The screen's action in the header: on the computer next to the title, with a «?» that says what it
// does; on the phone, under the title. Writing off asks for «Cambiar productos».
export const CountHead = (): JSX.Element | null => {
  const count = useCount();
  if (!canDo("products.edit")) return null;
  return (
    <HeadActions
      actions={[
        {
          label: "Dar de baja unidades",
          icon: "package-minus",
          shortcut: "count.writeOff",
          help: "Saca unidades del stock por rotura, vencimiento, uso interno u otro motivo que se escribe. No es una venta.",
          onClick: () => (count.isWritingOff.value = true),
        },
      ]}
    />
  );
};
