import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { formatMoney } from "@lib/format/formatMoney";
import { ActionBar, showToast } from "@lib/ui/index";
import { useSell } from "../useSell";
import { ChargeButton } from "./ChargeButton";
import { ChargeSheet } from "./ChargeSheet";
import { EmptySale } from "./EmptySale";
import { FinderRow } from "./FinderRow";
import { LineSheet } from "./LineSheet";
import { PhoneLine } from "./PhoneLine";
import text from "./sellText.module.css";
import list from "./sellList.module.css";
import styles from "./SellPhone.module.css";

// The phone: the lines in a list, the total and «Cobrar» always at hand in the bar.
export const SellPhone = (): JSX.Element => {
  const sell = useSell();
  const [lineId, setLineId] = useState<string | null>(null);
  const [isCharging, setIsCharging] = useState(false);
  const line = sell.lines.value.find(({ productId }) => productId === lineId);
  useEffect(() => {
    if (sell.isCharged.value) showToast({ text: `Cobrado · ${formatMoney(sell.total.value)}`, isOk: true });
  }, []);
  return (
    <div class={styles.stack}>
      <FinderRow />
      {sell.lines.value.length > 0 && (
        <div class={list.list}>
          {sell.lines.value.map((each) => (
            <PhoneLine key={each.productId} line={each} onOpen={() => setLineId(each.productId)} />
          ))}
        </div>
      )}
      <div class={`${text.quieter} ${styles.center}`}>{!sell.lines.value.length && <EmptySale />}</div>
      <ActionBar>
        <span class={`${styles.total} ${text.grow}`}>
          <span class={text.quieter}>Total</span>
          <span class={styles.number} data-keep>
            {formatMoney(sell.total.value)}
          </span>
        </span>
        <ChargeButton isShort onCharge={() => setIsCharging(true)} />
      </ActionBar>
      {line && <LineSheet line={line} onClose={() => setLineId(null)} />}
      {isCharging && <ChargeSheet onClose={() => setIsCharging(false)} />}
    </div>
  );
};
