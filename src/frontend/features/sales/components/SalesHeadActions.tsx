// CU-10 RF-VE-05 RF-VE-12 RF-US-22
import type { JSX } from "preact";
import { HeadActions, useViewport } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { useSales } from "../useSales";

// The screen's actions in the header: «Ver otro día», whose calendar opens next to its button, and, on the phone, the paper
// sales (on the computer, over the list: PaperButton).
export const SalesHeadActions = (): JSX.Element => {
  const { layer, dayAnchor } = useSales();
  const isPhone = useViewport().isPhone.value;
  return (
    <HeadActions
      actions={[
        ...(isPhone && canDo("sales.paper")
          ? [
              {
                label: "Cargar ventas en papel",
                icon: "calendar-clock" as const,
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
