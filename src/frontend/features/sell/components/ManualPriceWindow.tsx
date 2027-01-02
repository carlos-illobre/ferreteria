// CU-09: the window of ManualPriceDialog, in a file of its own.
// RF-PR-05: any price can be typed by hand, over the one there is, and taken off; far from the suggested one it goes to Anomalías (RF-PR-10).
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Button, Field, MoneyInput, Overlay, OverlayFoot, Stack } from "@modules/ui-kit/client/ui/index";
import { saleUnitNames } from "@shared/sell/saleUnitNames";
import { priceFromCost } from "@shared/sell/priceFromCost";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./ManualPriceWindow.module.css";

export interface ManualPriceWindowProps {
  line: SaleLine;
  onClose: () => void;
}

const suggestionOf = (suggested: number | null): string =>
  suggested === null ? "" : `Sugerido: ${formatMoney(suggested)}. `;

export const ManualPriceWindow = ({ line, onClose }: ManualPriceWindowProps): JSX.Element => {
  const sell = useSell();
  const product = sell.productOf(line);
  const [value, setValue] = useState<number | null>(sell.unitPrice(line) ?? 0);
  const suggested = priceFromCost(product, line.markup, line.supplierDiscount).unitPrice;
  // Empty or zero: no manual price.
  const use = (): void => {
    sell.setManualPrice(line, value || null);
    onClose();
  };
  const takeOff = (): void => {
    sell.backToCalculated(line);
    onClose();
  };
  const foot = (
    <OverlayFoot back={{ label: "Volver", onClick: onClose }}>
      <Button data-shortcut="window.main" variant="soft" onClick={use}>
        Usar este precio
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay title="Precio a mano" icon="pen-line" subtitle={product.name} foot={foot} onClose={onClose}>
      <Stack>
        <Field label={`Precio por ${saleUnitNames(product.unit).one}`} for="manual-price">
          <MoneyInput id="manual-price" value={value} onChange={setValue} onEnter={use} isReplaced />
        </Field>
        <p class={`${text.quiet} ${styles.note}`}>
          {`${suggestionOf(suggested)}Es el precio final, con el IVA incluido. Queda recordado para este producto. Si se aleja mucho, se anota en Anomalías.`}
        </p>
        {line.manualPrice !== null && (
          <div>
            <Button variant="soft" size="sm" icon="undo-2" onClick={takeOff}>
              Quitar el precio a mano
            </Button>
          </div>
        )}
      </Stack>
    </Overlay>
  );
};
