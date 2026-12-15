// CU-11 RF-IN-08 RF-IN-12
import type { JSX } from "preact";
import { HeadActions } from "@lib/ui/index";
import { useCount } from "../useCount";

// The screen's action in the header: on the computer next to the title, with a «?» that says what it
// does; on the phone, under the title.
export const CountHead = (): JSX.Element => {
  const count = useCount();
  return (
    <HeadActions
      actions={[
        {
          label: "Dar de baja unidades",
          icon: "package-minus",
          help: "Saca unidades del stock por rotura, vencimiento, uso interno u otro motivo que se escribe. No es una venta.",
          onClick: () => (count.isWritingOff.value = true),
        },
      ]}
    />
  );
};
