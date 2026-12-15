// CU-10 RF-VE-12
import type { JSX } from "preact";
import { Bars } from "@lib/ui/index";
import { useSales } from "../useSales";
import styles from "./HourBars.module.css";

// The day's sales by hour; quiet hours keep a sliver so they read as hours (sales.html hourBars).
export const HourBars = ({ class: className = "" }: { class?: string | undefined }): JSX.Element => {
  const { hours } = useSales().day.value;
  const most = Math.max(...hours.map(({ amount }) => amount), 1);
  const items = hours.map(({ hour, amount }) => ({
    label: hour,
    value: Math.max(4, Math.round((100 * amount) / most)),
  }));
  return (
    <div class={`${styles.hours} ${className}`}>
      <Bars class={styles.bars} items={items} />
    </div>
  );
};
