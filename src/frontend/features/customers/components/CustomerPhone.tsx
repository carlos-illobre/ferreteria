// CU-14 RF-CC-02 RF-CC-03 RF-CC-04 RF-CC-06 RF-US-22
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { formatMoney } from "@shared/money/formatMoney";
import { useNavigate } from "@lib/router/useNavigate";
import {
  ActionBar,
  Button,
  Card,
  CardBody,
  CountUp,
  Empty,
  Hero,
  Pill,
  Segmented,
  Stack,
} from "@lib/ui/index";
import { debtNote, invoiceText, lastPaymentAmount, takenTotal } from "../accountText";
import type { AccountView } from "../createAccount";
import { hasChargeSide } from "../hasChargeSide";
import { useAccount } from "../useAccount";
import { PhoneLines, PhonePayments } from "./PhoneAccountList";
import text from "@lib/theme/text.module.css";
import styles from "./CustomerPhone.module.css";

const views: { value: AccountView; label: string }[] = [
  { value: "owe", label: "Debe" },
  { value: "paid", label: "Pagos" },
];

// On the phone the three cards of the computer are one: what it owes, what it cost, the last payment.
const Note = (): JSX.Element => {
  const store = useAccount();
  const account = store.account.value;
  const last = account.payments[0];
  return (
    <>
      {debtNote(account, store.purchases.value)}
      {account.lines.length > 0 && (
        <>
          <br />
          {`Cuando lo llevó: ${formatMoney(takenTotal(account))} · Último pago: ${lastPaymentAmount(account)}${last ? ` el ${last.date}` : ""}`}
        </>
      )}
      {account.customer.isBlocked && (
        <>
          <br />
          <Pill tone="error" icon="ban">
            Bloqueado: no lleva a cuenta
          </Pill>
        </>
      )}
    </>
  );
};

const AllPaid = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <Card>
      <Empty icon="circle-check" title="Está al día">
        <div class={text.quiet}>No debe nada.</div>
        {canDo("sell.charge") && (
          <Button variant="soft" size="sm" icon="shopping-cart" onClick={() => navigate("/sell")}>
            Venderle algo
          </Button>
        )}
      </Empty>
    </Card>
  );
};

const List = (): JSX.Element => {
  const store = useAccount();
  if (store.view.value === "paid") return <PhonePayments />;
  return store.account.value.lines.length ? <PhoneLines /> : <AllPaid />;
};

// The phone: the same as the computer in one column; charging opens in a sheet from the bar.
export const CustomerPhone = (): JSX.Element => {
  const store = useAccount();
  return (
    <Stack>
      <Card>
        <CardBody>
          <Hero label="Debe hoy" note={<Note />}>
            <CountUp value={store.debt.value} />
          </Hero>
          <Pill tone="brand" size="lg" icon="receipt" class={styles.invoice}>
            {invoiceText(store.account.value)}
          </Pill>
        </CardBody>
      </Card>
      <Segmented
        label="Qué ver"
        isBlock
        options={views}
        value={store.view.value}
        onChange={(view) => (store.view.value = view)}
      />
      <List />
      {hasChargeSide() && (
        <ActionBar>
          <Button
            variant="primary"
            size="lg"
            isBlock
            isDisabled={!store.debt.value}
            onClick={() => (store.isPaying.value = true)}
          >
            Cobrar
          </Button>
        </ActionBar>
      )}
    </Stack>
  );
};
