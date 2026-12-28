// CU-14 RF-CC-01 RF-CC-06 RF-US-22
import type { JSX } from "preact";
import { HeadActions } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { useAccount } from "../useAccount";

// The screen's actions next to the title: editing the customer and blocking (or unblocking) it, with «Cambiar
// clientes».
export const AccountHeadActions = (): JSX.Element | null => {
  const account = useAccount();
  const isBlocked = account.account.value.customer.isBlocked;
  if (!canDo("customers.edit")) return null;
  return (
    <HeadActions
      actions={[
        {
          label: "Editar los datos",
          icon: "pen-line",
          shortcut: "customer.edit",
          help: "Cambia el nombre, la descripción, la factura y el CUIT del cliente.",
          onClick: () => (account.isEditing.value = true),
        },
        {
          label: isBlocked ? "Desbloquear" : "Bloquear",
          icon: isBlocked ? "circle-check" : "ban",
          shortcut: "customer.block",
          help: "Ya no puede llevar a cuenta; desbloquearlo lo vuelve a habilitar.",
          onClick: account.toggleBlock,
        },
      ]}
    />
  );
};
