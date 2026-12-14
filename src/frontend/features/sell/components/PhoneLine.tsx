import type { JSX } from "preact";
import { useEntryMarks } from "@lib/motion/useEntryMarks";
import { formatDecimal } from "@lib/format/formatDecimal";
import { formatMoney } from "@lib/format/formatMoney";
import { Stepper, Thumb, useFlash } from "@lib/ui/index";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import { DeviationPill } from "./DeviationPill";
import { photoLabels } from "@domain/ProductPhoto/photoLabels";
import { photoMorph } from "@domain/ProductPhoto/photoMorph";
import text from "./sellText.module.css";
import list from "./sellList.module.css";

export interface PhoneLineProps {
  line: SaleLine;
  onOpen: () => void;
}

const howOf = (line: SaleLine, price: number | null): string => {
  if (line.manualPrice !== null) return " c/u · a mano";
  return price === null ? " · tocá para elegir la ganancia o poner el precio" : ` c/u · ${line.markup} %`;
};

const PhoneLineText = ({ line }: { line: SaleLine }): JSX.Element => {
  const sell = useSell();
  const price = sell.unitPrice(line);
  return (
    <>
      <span class={text.row}>{sell.productOf(line).name}</span>
      <span class={text.quieter}>
        <span class={text.num} data-keep>
          {price === null ? "Sin precio" : formatMoney(price)}
        </span>
        {howOf(line, price)}
      </span>
      <span class={`${text.quieter} ${text.num}`}>{`Costo ${formatMoney(sell.costOf(line))}`}</span>
      {sell.deviationOf(line) !== 0 && (
        <span class={text.quieter}>
          <DeviationPill line={line} />
        </span>
      )}
    </>
  );
};

// A line on the phone: tapping it opens the same as on the computer (RNF-06) in a sheet.
export const PhoneLine = ({ line, onOpen }: PhoneLineProps): JSX.Element => {
  const sell = useSell();
  const product = sell.productOf(line);
  const price = sell.unitPrice(line);
  const amount = price === null ? "—" : formatMoney(price * line.quantity);
  const flash = useFlash<HTMLSpanElement>(amount, "right");
  return (
    // A line added later is brought in by the transition (SellPhone.module.css).
    <div class={list.item} {...useEntryMarks("lines")}>
      <Thumb
        src={product.photoUrl}
        size="sm"
        class={list.thumb}
        {...photoLabels(product)}
        onClick={(thumb) => photoMorph.open(thumb, () => (sell.photoId.value = product.id))}
      />
      <span
        class={list.main}
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(event) => event.key === "Enter" && onOpen()}
      >
        <PhoneLineText line={line} />
      </span>
      <span class={list.end}>
        <span ref={flash} class={`${text.row} ${text.num}`} data-keep>
          {amount}
        </span>
        <Stepper
          value={formatDecimal(line.quantity)}
          unit={unitLabel(product)}
          onStep={(direction) => sell.step(line, direction)}
        />
      </span>
    </div>
  );
};
