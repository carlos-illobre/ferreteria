// CU-14 RF-CC-03 RF-CC-05 RF-CC-06 RF-US-22
import type { ComponentProps, JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Button, Card, CardBody, Empty } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { useAccount } from "../useAccount";
import { DebtChangedNotice } from "./DebtChangedNotice";
import { PayForm } from "./PayForm";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./PaySide.module.css";

export const nothingOwed = "No debe nada.";

type CardProps = ComponentProps<typeof Card>;

export const PayButton = ({
  hasIcon,
  shortcut,
}: {
  hasIcon: boolean;
  // Its data-shortcut: of the page or of the phone's window.
  shortcut: string;
}): JSX.Element => {
  const store = useAccount();
  return (
    <Button
      variant="primary"
      size="lg"
      isBlock
      icon={hasIcon ? "hand-coins" : undefined}
      offWhy={store.debt.value ? null : nothingOwed}
      data-shortcut={shortcut}
      onClick={store.pay}
    >
      <span>Cobrar</span>
    </Button>
  );
};

// «Venderle algo» opens Vender, with «Vender».
const NothingToCharge = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <Empty icon="circle-check" title="No hay nada para cobrar" class={styles.empty}>
      <div class={text.quiet}>Puede seguir llevando a cuenta.</div>
      {canDo("sell.charge") && (
        <Button
          variant="soft"
          size="sm"
          icon="shopping-cart"
          data-shortcut="customer.sell"
          onClick={() => navigate("/sell")}
        >
          Venderle algo
        </Button>
      )}
    </Empty>
  );
};

// The card's title and foot: charging has «Cobrar» and its hint, except for a blocked customer; with
// nothing owed and not blocked there is nothing to charge.
const chargeOf = (owes: boolean, isBlocked: boolean): Partial<CardProps> => {
  if (!owes && !isBlocked) return {};
  if (isBlocked) return { foot: <PayButton hasIcon shortcut="customer.charge" /> };
  return {
    title: "Cobrar",
    foot: <PayButton hasIcon shortcut="customer.charge" />,
    footHint: "Se descuenta de lo más viejo primero",
  };
};

// Charging, always in sight (only for whoever may charge, hasChargeSide): all or part of the debt; blocked (said above
// the account, BlockedNotice), the customer can still pay. Not blocked and owing nothing: sell them something.
export const PaySide = (): JSX.Element => {
  const store = useAccount();
  const isBlocked = store.account.value.customer.isBlocked;
  const owes = store.debt.value > 0;
  return (
    <Card tag="aside" isScroll isPop isFootStacked {...chargeOf(owes, isBlocked)}>
      <CardBody gap="s4" class={styles.body}>
        {owes ? (
          <PayForm />
        ) : (
          <>
            <DebtChangedNotice />
            <NothingToCharge />
          </>
        )}
      </CardBody>
    </Card>
  );
};
