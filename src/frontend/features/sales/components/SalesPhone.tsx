// CU-10 RF-VE-08 RF-VE-09 RF-VE-12 RF-VE-13 RF-US-22
import type { JSX } from "preact";
import { ActionBar, Card, CardBody, Stack } from "@modules/ui-kit/client/ui/index";
import { hasCashButton } from "../hasCashButton";
import { useSales } from "../useSales";
import { CashButton } from "./CashButton";
import { PhoneSaleList } from "./PhoneSaleList";
import { PhoneSummary } from "./PhoneSummary";
import { SaleChips } from "./SaleChips";
import { SalesEmpty } from "./SalesEmpty";

// The phone: the day's summary (with the cash register by method and the sales by hour folded under
// it), the filters and the sales; the cash register's button in the bar.
export const SalesPhone = (): JSX.Element => {
  const day = useSales().day.value;
  return (
    <Stack isOneColumn>
      <Card>
        <CardBody>
          <PhoneSummary />
        </CardBody>
      </Card>
      <SaleChips />
      {day.sales.length ? <PhoneSaleList /> : <SalesEmpty />}
      {hasCashButton(day) && (
        <ActionBar>
          <CashButton hasIcon={false} />
        </ActionBar>
      )}
    </Stack>
  );
};
