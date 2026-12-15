// CU-14 RF-CC-01 RF-CC-06
import type { JSX } from "preact";
import { Button, Fill, Help, Icon, useViewport } from "@lib/ui/index";
import { useAccount } from "../useAccount";
import styles from "./AccountHeadActions.module.css";

interface ActionProps {
  variant: "soft" | "plain";
  class: string | undefined;
}

const EditButton = (props: ActionProps): JSX.Element => {
  const account = useAccount();
  return (
    <Button {...props} size="sm" onClick={() => (account.isEditing.value = true)}>
      <Icon name="pen-line" size="s" />
      Editar los datos
    </Button>
  );
};

const BlockButton = (props: ActionProps): JSX.Element => {
  const account = useAccount();
  const isBlocked = account.account.value.customer.isBlocked;
  return (
    <Button {...props} size="sm" onClick={account.toggleBlock}>
      <Icon name={isBlocked ? "circle-check" : "ban"} size="s" />
      {isBlocked ? "Desbloquear" : "Bloquear"}
    </Button>
  );
};

const MoreHelp = (): JSX.Element => (
  <Help title="Qué hace cada una" width={360} label="Qué hace cada acción">
    <p>
      <b>Editar los datos.</b> Cambia el nombre, la descripción, la factura y el CUIT del cliente.
    </p>
    <p>
      <b>{useAccount().account.value.customer.isBlocked ? "Desbloquear." : "Bloquear."}</b> Ya no puede llevar
      a cuenta; desbloquearlo lo vuelve a habilitar.
    </p>
  </Help>
);

// The screen's actions next to the title (no «…» menu, docs/ux/lineamientos.md; kit/frame.js
// data-dots-item): quiet buttons with a «?» on the computer, soft ones under the title on the phone.
export const AccountHeadActions = (): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const look: ActionProps = isPhone
    ? { variant: "soft", class: styles.phone }
    : { variant: "plain", class: styles.more };
  return (
    <Fill name="head-more">
      <EditButton {...look} />
      <BlockButton {...look} />
      {!isPhone && <MoreHelp />}
    </Fill>
  );
};
