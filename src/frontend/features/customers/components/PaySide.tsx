// CU-14 RF-CC-03 RF-CC-05 RF-CC-06
import type { JSX } from "preact";
import { useNavigate } from "@lib/motion/useNavigate";
import { Button, Empty, Icon, Notice, useAfterDelay } from "@lib/ui/index";
import { useAccount } from "../useAccount";
import { PayForm } from "./PayForm";
import text from "./customersText.module.css";
import styles from "./PaySide.module.css";

export const PayButton = ({ hasIcon }: { hasIcon: boolean }): JSX.Element => {
  const store = useAccount();
  const isBusy = useAfterDelay(store.isCharging.value);
  return (
    <Button
      variant="primary"
      size="lg"
      isBlock
      isBusy={isBusy}
      isDisabled={!store.debt.value}
      onClick={() => void store.pay()}
    >
      {hasIcon && <Icon name="hand-coins" />}
      <span>Cobrar</span>
    </Button>
  );
};

const Blocked = (): JSX.Element => (
  <Notice tone="error" icon="ban" isInline class={styles.blocked}>
    {`Bloqueado desde el ${useAccount().account.value.blockedSince ?? ""}: no puede llevar más a cuenta.`}
  </Notice>
);

const NothingToCharge = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <div class={styles.empty}>
      <Empty icon="circle-check" title="No hay nada para cobrar">
        <div class={text.quiet}>Puede seguir llevando a cuenta.</div>
        <Button variant="soft" size="sm" onClick={() => navigate("/sell")}>
          <Icon name="shopping-cart" size="s" />
          Venderle algo
        </Button>
      </Empty>
    </div>
  );
};

// Not blocked and owing nothing: nothing to charge, sell them something.
const AllPaid = (): JSX.Element => (
  <aside class={styles.side}>
    <div class={styles.body}>
      <NothingToCharge />
    </div>
  </aside>
);

const ChargeBody = ({ isBlocked }: { isBlocked: boolean }): JSX.Element => (
  <div class={styles.body}>
    {isBlocked && <Blocked />}
    {useAccount().debt.value ? <PayForm /> : <NothingToCharge />}
  </div>
);

const ChargeFoot = ({ isBlocked }: { isBlocked: boolean }): JSX.Element => (
  <div class={styles.foot}>
    <PayButton hasIcon />
    {!isBlocked && <span class={styles.hint}>Se descuenta de lo más viejo primero</span>}
  </div>
);

// Charging, always in sight: all or part of the debt; blocked, the customer can still pay
// (docs/ux/maqueta customer.html renderSide).
export const PaySide = (): JSX.Element => {
  const store = useAccount();
  const isBlocked = store.account.value.customer.isBlocked;
  if (!store.debt.value && !isBlocked) return <AllPaid />;
  return (
    <aside class={styles.side}>
      {!isBlocked && <h2 class={styles.title}>Cobrar</h2>}
      <ChargeBody isBlocked={isBlocked} />
      <ChargeFoot isBlocked={isBlocked} />
    </aside>
  );
};
