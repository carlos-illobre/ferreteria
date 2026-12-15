// CU-10 RF-VE-12
import type { JSX } from "preact";
import { Button, Pill } from "@lib/ui/index";
import { showDay } from "../salesActions";
import { useSales } from "../useSales";
import styles from "./CashBox.module.css";

// The past day shown, and the way back to today (sales.html dayBar).
export const DayBar = (): JSX.Element | null => {
  const sales = useSales();
  const label = sales.day.value.pastLabel;
  if (!label) return null;
  return (
    <div class={styles.head}>
      <Pill tone="outline" icon="history">
        {label}
      </Pill>
      <Button variant="plain" size="sm" onClick={() => void showDay(sales)}>
        Volver a hoy
      </Button>
    </div>
  );
};
