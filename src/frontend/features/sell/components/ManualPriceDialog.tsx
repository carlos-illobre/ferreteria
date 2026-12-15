import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { formatMoney } from "@lib/format/formatMoney";
import { formatThousands } from "@lib/format/formatThousands";
import { Button, Field, Input, Overlay } from "@lib/ui/index";
import { priceFromCost } from "@shared/sell/priceFromCost";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import text from "./sellText.module.css";
import styles from "./SellDialog.module.css";

interface PriceFormProps {
  line: SaleLine;
  onClose: () => void;
}

const suggestionOf = (suggested: number | null): string =>
  suggested === null ? "" : `Sugerido: ${formatMoney(suggested)}. `;

interface PriceFieldProps {
  value: string;
  onInput: (value: string) => void;
  onEnter: () => void;
}

// The phone opens its number keyboard, as in the other money inputs.
const PriceField = (props: PriceFieldProps): JSX.Element => (
  <Field label="Precio por unidad" for="manual-price">
    <Input id="manual-price" affix="$" isNumeric inputMode="numeric" {...props} />
  </Field>
);

const PriceForm = ({ line, onClose }: PriceFormProps): JSX.Element => {
  const sell = useSell();
  const product = sell.productOf(line);
  const [value, setValue] = useState(formatThousands(sell.unitPrice(line) ?? 0));
  const suggested = priceFromCost(product, line.markup, line.supplierDiscount).unitPrice;
  const use = (): void => {
    sell.setManualPrice(line, Number(value.replace(/\./g, "")) || null);
    onClose();
  };
  const foot = (
    <>
      <Button variant="plain" onClick={onClose}>
        Volver
      </Button>
      <span class={styles.spacer} />
      <Button variant="soft" onClick={use}>
        Usar este precio
      </Button>
    </>
  );
  return (
    <Overlay title="Precio a mano" icon="pen-line" subtitle={product.name} foot={foot} onClose={onClose}>
      <div class={styles.stack}>
        <PriceField value={value} onInput={setValue} onEnter={use} />
        <p class={`${text.quiet} ${styles.note}`}>
          {`${suggestionOf(suggested)}Queda recordado para este producto. Si se aleja mucho, se anota en Anomalías.`}
        </p>
      </div>
    </Overlay>
  );
};

// RF-PR-05: any price can be typed by hand; far from the suggested one it goes to Anomalías (RF-PR-10).
export const ManualPriceDialog = (): JSX.Element | null => {
  const sell = useSell();
  const line = sell.lines.value.find(({ productId }) => productId === sell.manualLineId.value);
  if (!line) return null;
  return <PriceForm key={line.productId} line={line} onClose={() => (sell.manualLineId.value = null)} />;
};
