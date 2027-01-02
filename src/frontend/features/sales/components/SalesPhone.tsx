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
import { SellerPick } from "./SellerPick";

// The main button, within the thumb's reach: the paper sales or, for who has none, the cash register's.
const Bar = (): JSX.Element | null => {
  if (canDo("sales.paper"))
    return (
      <ActionBar>
        <PaperButton />
      </ActionBar>
    );
  return hasCashButton(useSales().day.value) ? (
    <ActionBar>
      <CashButton />
    </ActionBar>
  ) : null;
};

// The phone: the day's summary (with the cash register by method and the sales by hour folded under it) with the cash
// register's button, the filters and the sales; the main button in the bar.
export const SalesPhone = (): JSX.Element => (
  <Stack isOneColumn>
    <Card>
      <CardBody>
        <PhoneSummary />
        {canDo("sales.paper") && <CashButton />}
      </CardBody>
    </Card>
    <SellerPick />
    <SaleChips />
    {useSales().day.value.sales.length ? <PhoneSaleList /> : <SalesEmpty />}
    <Bar />
  </Stack>
);
