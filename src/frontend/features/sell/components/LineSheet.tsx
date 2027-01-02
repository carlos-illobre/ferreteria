// RNF-06: tapping a line on the phone opens the same as on the computer: the markup, the formula, the
// manual price, «Sacar», the product's data (its name) and its barcode (with «Cambiar
// productos», RF-US-22).
import type { JSX } from "preact";
import { Button, Field, Overlay, OverlayFoot, Stack, Thumb } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { MarkupPicker } from "@domain/MarkupPicker/MarkupPicker";
import { PriceFormula } from "@domain/PriceFormula/PriceFormula";
import { DoubtPill } from "@domain/ProductRow/DoubtPill";
import { SupplierRow } from "@domain/ProductRow/SupplierRow";
import { SaleUnitField } from "@domain/SaleUnit/SaleUnitField";
import { StockLabel } from "@domain/StockLabel/StockLabel";
import type { SaleLine } from "@shared/sell/types";
import { photoTap } from "@domain/ProductPhoto/photoTap";
import { useSell } from "../useSell";
import { LineSheetManual } from "./LineSheetManual";
import text from "@modules/ui-kit/client/theme/text.module.css";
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
  const sell = useSell();
  const product = sell.productOf(line);
  return (
    <div class={styles.head}>
      <Thumb
        src={product.photoUrl}
        size="sm"
        {...photoTap(product, () => (sell.photoId.value = product.id))}
      />
      <span class={text.grow}>
        <button type="button" class={styles.name} onClick={() => (sell.detailId.value = product.id)}>
          {product.name}
        </button>
        <br />
        <span class={text.quieter}>
          <StockLabel product={product} />
          <DoubtPill product={product} />
        </span>
      </span>
    </div>
  );
};

const BarcodeOf = ({ line }: { line: SaleLine }): JSX.Element | null => {
  const sell = useSell();
  if (!canDo("products.edit")) return null;
  return (
    <Button
      variant="soft"
      size="sm"
      icon="barcode"
      class={styles.barcode}
      onClick={() => (sell.barcodeId.value = line.productId)}
    >
      {sell.productOf(line).barcode ? "Ver el código" : "Ponerle el código de barras"}
    </Button>
  );
};

export const LineSheet = ({ line, onClose }: LineSheetProps): JSX.Element => {
  const sell = useSell();
  const remove = (): void => {
    onClose();
    sell.remove(line);
  };
  const foot = (
    <OverlayFoot
      start={
        <Button variant="plain" icon="trash-2" onClick={remove}>
          Sacar
        </Button>
      }
    >
      <Button variant="soft" icon="pen-line" onClick={() => (sell.manualLineId.value = line.productId)}>
        Poner el precio a mano
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay title="Renglón" foot={foot} onClose={onClose}>
      <Stack>
        <LineSheetHead line={line} />
        <SaleUnitField product={sell.productOf(line)} onChoose={(chosen) => sell.chooseUnit(line, chosen)} />
        {line.manualPrice === null ? <LinePricing line={line} /> : <LineSheetManual line={line} />}
        <SupplierRow product={sell.productOf(line)} isInCard={false} />
        <BarcodeOf line={line} />
      </Stack>
    </Overlay>
  );
};
