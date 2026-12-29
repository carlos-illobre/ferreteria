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
import { ReceiptRows } from "./components/ReceiptRows";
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

const Make = ({ data, reload }: { data: Shown; reload: () => void }): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  if (!canDo("payroll.manage") || data.toMake.length === 0) return null;
  const make = <MakeReceipts toMake={data.toMake} reload={reload} />;
  return isPhone ? <ActionBar>{make}</ActionBar> : <div class={styles.wrap}>{make}</div>;
};

const Payslips = ({ data, reload }: { data: Shown; reload: () => void }): JSX.Element => {
  const { receipts, toMake, missing } = data;
  return (
    <Stack isOneColumn>
      <MissingNotice count={missing} />
      <Make data={data} reload={reload} />
      {receipts.length > 0 ? <ReceiptRows receipts={receipts} /> : <None canMake={toMake.length > 0} />}
    </Stack>
  );
};

export const PayslipsScreen = (): JSX.Element => (
  <PayrollScreen load={load}>{(data, reload) => <Payslips data={data} reload={reload} />}</PayrollScreen>
);
