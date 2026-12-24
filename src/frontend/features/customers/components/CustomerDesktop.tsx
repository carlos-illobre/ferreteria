// CU-14 RF-CC-02 RF-CC-04 RF-CC-06 RF-US-22
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { Columns, Empty, Help, Segmented, Table, Toolbar } from "@modules/ui-kit/client/ui/index";
import type { AccountView } from "../createAccount";
import { hasChargeSide } from "../hasChargeSide";
import { useAccount } from "../useAccount";
import { BlockedNotice } from "./BlockedNotice";
import { DebtCards } from "./DebtCards";
import { OwedTable } from "./OwedTable";
import { PaymentsTable } from "./PaymentsTable";
import { PaySide } from "./PaySide";
import text from "@modules/ui-kit/client/theme/text.module.css";

const views: { value: AccountView; label: string }[] = [
  { value: "owe", label: "Lo que debe" },
  { value: "paid", label: "Pagos" },
];

const countOf = (view: AccountView, lines: number, payments: number): string => {
  if (view === "paid") return countText(payments, "pago");
  return lines ? countText(lines, "renglón", { many: "renglones" }) : "";
};

const Tools = (): JSX.Element => {
  const store = useAccount();
  const { lines, payments } = store.account.value;
  return (
    <Toolbar count={countOf(store.view.value, lines.length, payments.length)}>
      <Segmented
        label="Qué ver"
        options={views}
        value={store.view.value}
        onChange={(view) => (store.view.value = view)}
      />
      <Help title="Cada compra">Tocá un renglón para ver cómo se calcula su precio de hoy.</Help>
    </Toolbar>
  );
};

const List = (): JSX.Element => {
  const store = useAccount();
  if (store.view.value === "paid") return <PaymentsTable />;
  if (store.account.value.lines.length) return <OwedTable />;
  const allPaid = (
    <Empty icon="circle-check" title="Está al día">
      <div class={text.quiet}>No debe nada.</div>
    </Empty>
  );
  return <Table columns={[]} empty={allPaid} />;
};

// What the customer owes and what they paid on the left, under the notice of a blocked one; charging, always in
// sight on the right, for whoever may charge (without it, the account takes the whole width).
export const CustomerDesktop = (): JSX.Element => {
  const isBlocked = useAccount().account.value.customer.isBlocked;
  return (
    <Columns
      side={hasChargeSide() && <PaySide />}
      mainRows={`${isBlocked ? "auto " : ""}auto auto minmax(0, 1fr)`}
    >
      <BlockedNotice />
      <DebtCards />
      <Tools />
      <List />
    </Columns>
  );
};
