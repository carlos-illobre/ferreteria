// CU-10 RF-VE-12
import type { JSX } from "preact";
import { CalendarPopover, useViewport } from "@lib/ui/index";
import { today } from "@domain/mocks/today";
import { daysBefore } from "../daysBefore";
import { showDay } from "../salesActions";
import { useSales } from "../useSales";

// «Ver otro día»: the calendar up to today, on the day shown (yesterday, from today); today goes back
// to today (sales.html otherDay).
export const OtherDay = ({ anchor }: { anchor: HTMLElement }): JSX.Element => {
  const sales = useSales();
  const { date, pastLabel } = sales.day.value;
  return (
    <CalendarPopover
      anchor={anchor}
      value={pastLabel ? date : daysBefore(today, 1)}
      today={today}
      max={today}
      title={useViewport().isPhone.value ? "Ver otro día" : undefined}
      onPick={(day) => void showDay(sales, day)}
      onClose={() => (sales.dayAnchor.value = null)}
    />
  );
};
