// A line on the phone: tapping it opens the same as on the computer (RNF-06) in a sheet.
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { ListItem, Stepper, Thumb, useFlash } from "@modules/ui-kit/client/ui/index";
import { DoubtPill } from "@domain/ProductRow/DoubtPill";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import { CostText } from "./CostText";
import { DeviationPill } from "./DeviationPill";
import { OldPrice } from "./OldPrice";
import { photoTap } from "@domain/ProductPhoto/photoTap";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./PhoneLine.module.css";

export interface PhoneLineProps {
  line: SaleLine;
  onOpen: () => void;
}

const howOf = (line: SaleLine, price: number | null): string => {
  if (line.manualPrice !== null) return " c/u · a mano";
  return price === null
    ? " · tocá para elegir la ganancia o poner el precio"
    : ` c/u · ${formatPercent(line.markup ?? 0)}`;
};

const PhoneLineText = ({ line }: { line: SaleLine }): JSX.Element => {
  const sell = useSell();
  const price = sell.unitPrice(line);
  return (
    <>
      <span class={text.row}>
        {sell.productOf(line).name}
        <DoubtPill product={sell.productOf(line)} />
      </span>
      <span class={text.quieter}>
        <OldPrice value={sell.oldPrices.value[line.productId]} />
        <span
          class={`${styles.each} ${line.manualPrice === null ? "" : styles.manual} ${text.num}`}
          data-keep
        >
          {price === null ? "Sin precio" : formatMoney(price)}
        </span>
        {howOf(line, price)}
      </span>
      <span class={styles.cost}>
        <CostText cost={sell.costOf(line)} />
      </span>
      {sell.deviationOf(line) !== 0 && (
        <span class={text.quieter}>
          <DeviationPill line={line} />
        </span>
      )}
    </>
  );
};

export const PhoneLine = ({ line, onOpen }: PhoneLineProps): JSX.Element => {
  const sell = useSell();
  const product = sell.productOf(line);
  const price = sell.unitPrice(line);
  const amount = price === null ? "—" : formatMoney(price * line.quantity);
  const flash = useFlash<HTMLSpanElement>(amount, "right");
  return (
    <ListItem
      lead={
        <Thumb
          src={product.photoUrl}
          size="sm"
          {...photoTap(product, () => (sell.photoId.value = product.id))}
        />
      }
      end={
        <>
          <span class={text.num}>
            {price !== null && <span class={text.quieter}>total </span>}
            <span ref={flash} class={text.row} data-keep>
              {amount}
            </span>
          </span>
          <Stepper
            value={formatDecimal(line.quantity)}
            unit={unitLabel(product)}
            onStep={(direction) => sell.step(line, direction)}
          />
        </>
      }
      onMainClick={onOpen}
    >
      <PhoneLineText line={line} />
    </ListItem>
  );
};
