// CU-07 CU-08 RF-IN-06 RF-IN-07 RF-LP-15 RF-US-22
import type { JSX } from "preact";
import { HeadActions } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { addToOrder } from "@domain/OrderAdd/addToOrder";
import { useProductRecord } from "../useProductRecord";

// The screen's actions in the header: «Agregar a un pedido» among the header's buttons, the other next to
// the title with a «?» that says what each does; on the phone, both in a row under the title. Each with its
// permission: «Pedidos» and «Cambiar productos».
export const ProductHeadActions = (): JSX.Element => {
  const record = useProductRecord();
  return (
    <HeadActions
      actions={[
        ...(canDo("orders.manage")
          ? [
              {
                label: "Agregar a un pedido",
                icon: "clipboard-plus" as const,
                shortcut: "product.order",
                help: "Lo suma al pedido en borrador de su proveedor.",
                isMain: true,
                onClick: () => addToOrder({ product: record.file.value.product, isNamed: false }),
              },
            ]
          : []),
        ...(canDo("products.edit")
          ? [
              {
                label: "Editar ubicación y mínimo",
                icon: "map-pin" as const,
                shortcut: "product.place",
                help: "Dónde está en el local y debajo de cuántas unidades avisa que hay que pedirlo.",
                onClick: () => (record.isPlacing.value = true),
              },
            ]
          : []),
      ]}
    />
  );
};
