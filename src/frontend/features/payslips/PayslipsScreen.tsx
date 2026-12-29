// CU-26 RF-RS-01 RF-RS-13 RF-RS-43 RF-RS-61: Recibos de sueldo: the receipts of every month, how many data are missing and the ones to make.
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { ActionBar, Empty, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import type { ReceiptsData } from "@shared/payslips/types";
import { getPending, getReceipts } from "./api";
import { MakeReceipts } from "./components/MakeReceipts";
import { MissingNotice } from "./components/MissingNotice";
import { PayrollScreen } from "./components/PayrollScreen";
import { ReceiptSearch } from "./components/ReceiptSearch";
import styles from "./Payslips.module.css";

const load = async (): Promise<ReceiptsData & { missing: number }> => {
  const [receipts, pending] = await Promise.all([getReceipts(), getPending()]);
  return { ...receipts, missing: pending.length };
};

const None = ({ canMake }: { canMake: boolean }): JSX.Element => (
  <Empty icon="receipt-text" title="Todavía no hay recibos">
    {!canMake && (
      <div class={text.quiet}>Primero hay que cargar el comercio, con su primer mes, y un empleado.</div>
    )}
  </Empty>
);

type Shown = Awaited<ReturnType<typeof load>>;

// Before the first receipt there is nothing to look for: only what makes them.
const First = ({ make, canMake }: { make: JSX.Element | null; canMake: boolean }): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  return (
    <>
      {make && (isPhone ? <ActionBar>{make}</ActionBar> : <div class={styles.wrap}>{make}</div>)}
      <None canMake={canMake} />
    </>
  );
};

const Payslips = ({ data, reload }: { data: Shown; reload: () => void }): JSX.Element => {
  const { receipts, toMake, missing } = data;
  const canMake = toMake.length > 0;
  const make = canDo("payroll.manage") && canMake ? <MakeReceipts toMake={toMake} reload={reload} /> : null;
  return (
    <Stack isOneColumn>
      <MissingNotice count={missing} />
      {receipts.length > 0 ? (
        <ReceiptSearch receipts={receipts}>{make}</ReceiptSearch>
      ) : (
        <First {...{ make, canMake }} />
      )}
    </Stack>
  );
};

export const PayslipsScreen = (): JSX.Element => (
  <PayrollScreen load={load}>{(data, reload) => <Payslips data={data} reload={reload} />}</PayrollScreen>
);
