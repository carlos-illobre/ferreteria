// CU-14 RF-CC-02 RF-CC-04
import type { JSX } from "preact";
import { Empty, Help, Segmented } from "@lib/ui/index";
import type { AccountView } from "../createAccount";
import { useAccount } from "../useAccount";
import { DebtCards } from "./DebtCards";
import { OwedTable } from "./OwedTable";
import { PaymentsTable } from "./PaymentsTable";
import { PaySide } from "./PaySide";
import text from "./customersText.module.css";
import styles from "./CustomerDesktop.module.css";

const views: { value: AccountView; label: string }[] = [
  { value: "owe", label: "Lo que debe" },
  { value: "paid", label: "Pagos" },
];

const countOf = (view: AccountView, lines: number, payments: number): string => {
  if (view === "paid") return `${payments} pagos`;
  return lines ? `${lines} renglones` : "";
};

const Tools = (): JSX.Element => {
  const store = useAccount();
  const { lines, payments } = store.account.value;
  return (
    <div class={styles.tools}>
      <Segmented
        label="Qué ver"
        options={views}
        value={store.view.value}
        onChange={(view) => (store.view.value = view)}
      />
      <Help title="Cada compra">Tocá un renglón para ver cómo se calcula su precio de hoy.</Help>
      <span class={styles.count}>{countOf(store.view.value, lines.length, payments.length)}</span>
    </div>
  );
};

const List = (): JSX.Element => {
  const store = useAccount();
  if (store.view.value === "paid") return <PaymentsTable />;
  if (store.account.value.lines.length) return <OwedTable />;
  return (
    <div class={styles.box}>
      <Empty icon="circle-check" title="Está al día">
        <div class={text.quiet}>No debe nada.</div>
      </Empty>
    </div>
  );
};

// What the customer owes and what they paid on the left; charging, always in sight on the right
// (docs/ux/maqueta/desktop/customer).
export const CustomerDesktop = (): JSX.Element => (
  <div class={styles.cs}>
    <div class={styles.left}>
      <DebtCards />
      <Tools />
      <List />
    </div>
    <PaySide />
  </div>
);
