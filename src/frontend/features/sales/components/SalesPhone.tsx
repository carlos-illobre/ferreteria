// CU-10 RF-VE-08 RF-VE-09 RF-VE-12 RF-VE-13
import type { JSX } from "preact";
import { ActionBar } from "@lib/ui/index";
import { useSales } from "../useSales";
import { CashButton } from "./CashButton";
import { PhoneSaleList } from "./PhoneSaleList";
import { PhoneSummary } from "./PhoneSummary";
import { SaleChips } from "./SaleChips";
import { SalesEmpty } from "./SalesEmpty";
import styles from "./SalesPhone.module.css";

// The phone: the day's summary (with the cash register by method and the sales by hour folded under
// it), the filters and the sales; the cash register's button in the bar (docs/ux/maqueta/phone/sales).
export const SalesPhone = (): JSX.Element => (
  <div class={styles.stack}>
    <div class={styles.card}>
      <div class={styles.body}>
        <PhoneSummary />
      </div>
    </div>
    <SaleChips />
    {useSales().day.value.sales.length ? <PhoneSaleList /> : <SalesEmpty />}
    <ActionBar>
      <CashButton hasIcon={false} />
    </ActionBar>
  </div>
);
