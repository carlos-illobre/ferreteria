// CU-10 RF-VE-05 RF-VE-08 RF-VE-09 RF-VE-12 RF-VE-13 RF-US-22
import type { JSX } from "preact";
import { ActionBar, Card, CardBody, Stack } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { hasCashButton } from "../hasCashButton";
import { useSales } from "../useSales";
import { CashButton } from "./CashButton";
import { PaperButton } from "./PaperButton";
import { PhoneSaleList } from "./PhoneSaleList";
import { PhoneSummary } from "./PhoneSummary";
import { SaleChips } from "./SaleChips";
import { SalesEmpty } from "./SalesEmpty";

// The phone: the day's summary (with the cash register by method and the sales by hour folded under it) and the cash
// register's button in its card, the filters and the sales; the main button in the bar: the paper sales or, for who has
// none, the cash register's.
export const SalesPhone = (): JSX.Element => {
  const day = useSales().day.value;
  const hasPaper = canDo("sales.paper");
  const cash = hasCashButton(day) && <CashButton />;
  return (
    <Stack isOneColumn>
      <Card>
        <CardBody>
          <PhoneSummary />
          {hasPaper && cash}
        </CardBody>
      </Card>
      <SaleChips />
      {day.sales.length ? <PhoneSaleList /> : <SalesEmpty />}
      {(hasPaper || cash) && <ActionBar>{hasPaper ? <PaperButton /> : cash}</ActionBar>}
    </Stack>
  );
};
