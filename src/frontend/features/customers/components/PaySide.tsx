// CU-14 RF-CC-03 RF-CC-05 RF-CC-06 RF-US-22
import type { ComponentProps, JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Button, Card, CardBody, Empty, Notice } from "@lib/ui/index";
import { canDo } from "@domain/Access/canDo";
import { useAccount } from "../useAccount";
import { PayForm } from "./PayForm";
import text from "@lib/theme/text.module.css";
import styles from "./PaySide.module.css";

type CardProps = ComponentProps<typeof Card>;

export const PayButton = ({ hasIcon }: { hasIcon: boolean }): JSX.Element => {
  const store = useAccount();
  return (
    <Button
      variant="primary"
      size="lg"
      isBlock
      icon={hasIcon ? "hand-coins" : undefined}
      isDisabled={!store.debt.value}
      onClick={store.pay}
    >
      <span>Cobrar</span>
    </Button>
  );
};

const Blocked = (): JSX.Element => (
  <Notice tone="error" icon="ban" isInline iconSize="m">
    {`Bloqueado desde el ${useAccount().account.value.blockedSince ?? ""}: no puede llevar más a cuenta.`}
  </Notice>
);

// «Venderle algo» opens Vender, with «Vender».
const NothingToCharge = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <Empty icon="circle-check" title="No hay nada para cobrar" class={styles.empty}>
      <div class={text.quiet}>Puede seguir llevando a cuenta.</div>
      {canDo("sell.charge") && (
        <Button variant="soft" size="sm" icon="shopping-cart" onClick={() => navigate("/sell")}>
          Venderle algo
        </Button>
      )}
    </Empty>
  );
};

// The card's title and foot: charging has «Cobrar» and its hint, except for a blocked customer; with
// nothing owed and not blocked there is nothing to charge; without «Cobrar cuentas», nothing to charge with.
const chargeOf = (owes: boolean, isBlocked: boolean): Partial<CardProps> => {
  if ((!owes && !isBlocked) || !canDo("customers.charge")) return {};
  if (isBlocked) return { foot: <PayButton hasIcon /> };
  return { title: "Cobrar", foot: <PayButton hasIcon />, footHint: "Se descuenta de lo más viejo primero" };
};

// Charging, always in sight: all or part of the debt; blocked, the customer can still pay. Not blocked and owing nothing: sell them something.
export const PaySide = (): JSX.Element => {
  const store = useAccount();
  const isBlocked = store.account.value.customer.isBlocked;
  const owes = store.debt.value > 0;
  return (
    <Card tag="aside" isScroll isPop isFootStacked {...chargeOf(owes, isBlocked)}>
      <CardBody gap="s4" class={styles.body}>
        {isBlocked && <Blocked />}
        {owes ? canDo("customers.charge") && <PayForm /> : <NothingToCharge />}
      </CardBody>
    </Card>
  );
};
