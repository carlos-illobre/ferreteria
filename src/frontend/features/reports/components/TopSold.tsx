// CU-16 RF-RE-02
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import { useReports } from "../useReports";
import styles from "./TopSold.module.css";

// The products that brought in the most money in the period, adding up all their sales.
export const TopSold = (): JSX.Element => {
  const top = useReports().report.value.topSold;
  const shown = top.slice(0, useViewport().isPhone.value ? 4 : 6);
  if (!shown.length) return <div class={text.quiet}>Sin ventas en el período</div>;
  return (
    <Stack gap="none" isStaggered>
      {shown.map(({ name, amount }, index) => (
        <div key={name} class={styles.rank}>
          <span class={styles.n}>{index + 1}</span>
          <span class={styles.name}>{name}</span>
          <span class={`${text.row} ${text.num}`}>{formatMoney(amount)}</span>
        </div>
      ))}
    </Stack>
  );
};
