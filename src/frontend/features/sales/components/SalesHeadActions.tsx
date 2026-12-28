// CU-10 RF-VE-05 RF-VE-12 RF-US-22
import type { JSX } from "preact";
import { HeadActions } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { useSales } from "../useSales";

// The screen's actions in the header: the paper sales (the main one, with «Ventas en papel») and «Ver otro día»,
// whose calendar opens next to its button.
export const SalesHeadActions = (): JSX.Element => {
  const { layer, dayAnchor } = useSales();
  return (
    <HeadActions
      actions={[
        ...(canDo("sales.paper")
          ? [
              {
                label: "Cargar ventas en papel",
                icon: "calendar-clock" as const,
                shortcut: "sales.paper",
                isMain: true,
                help: "Carga juntas las ventas que se anotaron en papel en un día (por ejemplo, sin luz o sin internet), a mano o desde una foto del cuaderno.",
                onClick: () => (layer.value = { kind: "paper" }),
              },
            ]
          : []),
        {
          label: "Ver otro día",
          icon: "history",
          shortcut: "sales.otherDay",
          help: "Muestra las ventas y la caja de un día anterior.",
          onClick: (event) => (dayAnchor.value = event.currentTarget as HTMLElement),
        },
      ]}
    />
  );
};
