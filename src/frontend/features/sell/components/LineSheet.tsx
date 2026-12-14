import type { JSX } from "preact";
import { Button, Field, Icon, Overlay, Thumb } from "@lib/ui/index";
import { MarkupPicker } from "@domain/MarkupPicker/MarkupPicker";
import { PriceFormula } from "@domain/PriceFormula/PriceFormula";
import { StockLabel } from "@domain/StockLabel/StockLabel";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import { LineSheetManual } from "./LineSheetManual";
import text from "./sellText.module.css";
import dialog from "./SellDialog.module.css";
import styles from "./LineSheet.module.css";

export interface LineSheetProps {
  line: SaleLine;
  onClose: () => void;
}

// The markup and how the price comes out, with the supplier's suggested discount (RF-PR-02, RF-PR-04, RF-PR-08).
const LinePricing = ({ line }: { line: SaleLine }): JSX.Element => {
  const sell = useSell();
  const product = sell.productOf(line);
  return (
    <>
      <Field label="Ganancia">
        <MarkupPicker
          markups={sell.data.settings.markups}
          value={line.markup}
          onChange={(markup) => sell.setMarkup(line, markup)}
        />
      </Field>
      <PriceFormula
        product={product}
        markup={line.markup}
        lineDiscount={line.supplierDiscount}
        suggestedDiscount={sell.data.settings.supplierDiscounts[product.supplier]}
        onDiscount={(isOn) => sell.setSupplierDiscount(line, isOn)}
      />
    </>
  );
};

const LineSheetHead = ({ line }: { line: SaleLine }): JSX.Element => {
  const product = useSell().productOf(line);
  return (
    <div class={styles.head}>
      <Thumb src={product.photoUrl} size="sm" />
      <span class={text.grow}>
        <button type="button" class={styles.name}>
          {product.name}
        </button>
        <br />
        <span class={text.quieter}>
          <StockLabel product={product} />
        </span>
      </span>
    </div>
  );
};

// RNF-06: tapping a line on the phone opens the same as on the computer. Product data and barcode
// open in T3 (docs/plan/construccion-frontend.md): their buttons do nothing yet.
export const LineSheet = ({ line, onClose }: LineSheetProps): JSX.Element => {
  const sell = useSell();
  const remove = (): void => {
    onClose();
    sell.remove(line);
  };
  const foot = (
    <>
      <Button variant="plain" onClick={remove}>
        <Icon name="trash-2" size="s" />
        Sacar
      </Button>
      <span class={dialog.spacer} />
      <Button variant="soft" onClick={() => (sell.manualLineId.value = line.productId)}>
        <Icon name="pen-line" size="s" />
        Poner el precio a mano
      </Button>
    </>
  );
  return (
    <Overlay title="Renglón" foot={foot} onClose={onClose}>
      <div class={dialog.stack}>
        <LineSheetHead line={line} />
        {line.manualPrice === null ? <LinePricing line={line} /> : <LineSheetManual line={line} />}
        <Button variant="soft" size="sm" class={styles.barcode}>
          <Icon name="barcode" size="s" />
          Actualizar el código de barras
        </Button>
      </div>
    </Overlay>
  );
};
