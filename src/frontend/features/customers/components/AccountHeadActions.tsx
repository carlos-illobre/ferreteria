// CU-14 RF-CC-01 RF-CC-06
import type { JSX } from "preact";
import { HeadActions } from "@lib/ui/index";
import { useAccount } from "../useAccount";

// The screen's actions next to the title: editing the customer and blocking (or unblocking) it.
export const AccountHeadActions = (): JSX.Element => {
  const account = useAccount();
  const isBlocked = account.account.value.customer.isBlocked;
  return (
    <HeadActions
      actions={[
        {
          label: "Editar los datos",
          icon: "pen-line",
          help: "Cambia el nombre, la descripción, la factura y el CUIT del cliente.",
          onClick: () => (account.isEditing.value = true),
        },
        {
          label: isBlocked ? "Desbloquear" : "Bloquear",
          icon: isBlocked ? "circle-check" : "ban",
          help: "Ya no puede llevar a cuenta; desbloquearlo lo vuelve a habilitar.",
          onClick: account.toggleBlock,
        },
      ]}
    />
  );
};
