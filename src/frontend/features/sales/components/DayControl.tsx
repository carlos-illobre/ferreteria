// CU-10 RF-VE-12
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { Button, Icon } from "@modules/ui-kit/client/ui/index";
import { shownDayText } from "../shownDayText";
import { useSales } from "../useSales";
import styles from "./DayControl.module.css";

// The one place of the day: the button says which one is seen and opens the calendar of «Ver otro día» next to it; on another
// day it takes the brand's colour, with the way back to today beside it.
export const DayControl = (): JSX.Element => {
  const sales = useSales();
  const box = useRef<HTMLDivElement>(null);
  const isPast = sales.day.value.pastLabel !== null;
  const text = shownDayText(sales.day.value);
  // It goes away with today: the cursor stays on the day.
  const backToToday = (): void => {
    box.current?.querySelector("button")?.focus();
    void sales.showDay();
  };
  return (
    <div ref={box} class={styles.day}>
      <Button
        icon="calendar"
        label={`Ver otro día: ${text}`}
        class={isPast ? styles.isPast : ""}
        data-shortcut="sales.otherDay"
        data-more="Ver otro día"
        onClick={(event) => (sales.dayAnchor.value = event.currentTarget as HTMLElement)}
      >
        {text}
        <Icon name="chevron-down" size="s" />
      </Button>
      {isPast && <Button onClick={backToToday}>Volver a hoy</Button>}
    </div>
  );
};
