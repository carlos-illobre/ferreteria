import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { formatMoney } from "@lib/format/formatMoney";
import { ActionBar, useFlash } from "@lib/ui/index";
import { useSell } from "../useSell";
import { ChargeButton } from "./ChargeButton";
import { ChargeSheet } from "./ChargeSheet";
import { DoneCard } from "./DoneCard";
import { EmptySale } from "./EmptySale";
import { FinderRow } from "./FinderRow";
import { LineSheet } from "./LineSheet";
import { LinesTools } from "./LinesTools";
import { PhoneLine } from "./PhoneLine";
import text from "./sellText.module.css";
import list from "./sellList.module.css";
import styles from "./SellPhone.module.css";

const Lines = ({ onOpen }: { onOpen: (productId: string) => void }): JSX.Element => {
  const lines = useSell().lines.value;
  if (!lines.length)
    return (
      <div class={`${text.quieter} ${styles.center}`}>
        <EmptySale />
      </div>
    );
  return (
    <div class={`${list.list} ${styles.lines}`}>
      {lines.map((each) => (
        <PhoneLine key={each.productId} line={each} onOpen={() => onOpen(each.productId)} />
      ))}
    </div>
  );
};

// The total and «Cobrar» always at hand; once charged, the done card takes their place.
const TotalBar = ({ onCharge }: { onCharge: () => void }): JSX.Element => {
  const total = formatMoney(useSell().total.value);
  const flash = useFlash<HTMLSpanElement>(total);
  return (
    <ActionBar>
      <span class={`${styles.total} ${text.grow}`}>
        <span class={text.quieter}>Total</span>
        <span ref={flash} class={styles.number} data-keep>
          {total}
        </span>
      </span>
      <ChargeButton isShort onCharge={onCharge} />
    </ActionBar>
  );
};

// The phone: the same as the computer, in one column; the lines open in a sheet.
export const SellPhone = (): JSX.Element => {
  const sell = useSell();
  const [lineId, setLineId] = useState<string | null>(null);
  const [isCharging, setIsCharging] = useState(false);
  const line = sell.lines.value.find(({ productId }) => productId === lineId);
  const isCharged = sell.isCharged.value;
  return (
    <div class={styles.stack}>
      <FinderRow />
      {isCharged && <DoneCard />}
      <LinesTools />
      <Lines onOpen={setLineId} />
      {!isCharged && <TotalBar onCharge={() => setIsCharging(true)} />}
      {line && <LineSheet line={line} onClose={() => setLineId(null)} />}
      {isCharging && <ChargeSheet onClose={() => setIsCharging(false)} />}
    </div>
  );
};
