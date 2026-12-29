// CU-10 RF-VE-09 RF-VE-12 RF-VE-13
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Notice, Pill } from "@modules/ui-kit/client/ui/index";
import { useSales } from "../useSales";
import { CloseDifferences } from "./CloseDifferences";
import { DayBar } from "./DayBar";
import { LateNotice } from "./LateNotice";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./CashBox.module.css";

const Closed = (): JSX.Element | null => {
  const { close } = useSales().day.value;
  if (!close) return null;
  const isFine = !close.differences.length;
  return (
    <>
      <DayBar />
      <Notice
        tone={isFine ? "success" : "urgent"}
        icon={isFine ? "circle-check" : "triangle-alert"}
        iconSize="m"
        isInline
      >
        {`Cerrada a las ${close.time}. `}
        {isFine ? "Todo coincidió." : <CloseDifferences differences={close.differences} />}
      </Notice>
      <LateNotice />
    </>
  );
};

// Not opened yet, open since when and with how much change, or closed and how it went.
export const CashBoxHead = (): JSX.Element => {
  const { opening, close } = useSales().day.value;
  if (!opening)
    return (
      <div class={styles.head}>
        <Pill tone="outline" icon="lock">
          Caja sin abrir
        </Pill>
      </div>
    );
  if (close) return <Closed />;
  return (
    <div class={styles.head}>
      <Pill tone="success" icon="circle-check">
        Caja abierta
      </Pill>
      <span class={text.quieter}>{`desde las ${opening.time} · cambio ${formatMoney(opening.change)}`}</span>
    </div>
  );
};
