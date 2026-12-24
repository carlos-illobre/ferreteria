// CU-10 RF-VE-12
import type { JSX } from "preact";
import { CalendarPopover, useViewport } from "@modules/ui-kit/client/ui/index";
import { addDays } from "@modules/es-ar/shared/addDays";
import { useSales } from "../useSales";

// «Ver otro día»: the calendar up to today, on the day shown (yesterday, from today); today goes back
// to today.
export const OtherDay = ({ anchor }: { anchor: HTMLElement }): JSX.Element => {
  const sales = useSales();
  const { date, pastLabel } = sales.day.value;
  const { today } = sales.data;
  return (
    <CalendarPopover
      anchor={anchor}
      value={pastLabel ? date : addDays(today, -1)}
      today={today}
      max={today}
      title={useViewport().isPhone.value ? "Ver otro día" : undefined}
      onPick={(day) => void sales.showDay(day)}
      onClose={() => (sales.dayAnchor.value = null)}
    />
  );
};
