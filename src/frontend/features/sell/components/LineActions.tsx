// CU-09 RF-TE-40: what can be done with the line from the window of its product: its quantity, its price by hand and
// taking it out, all within reach of the arrows.
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { Button, Stepper } from "@modules/ui-kit/client/ui/index";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import styles from "./LineActions.module.css";

export const LineActions = ({ line }: { line: SaleLine }): JSX.Element => {
  const sell = useSell();
  const close = (): void => void (sell.detailId.value = null);
  return (
    <div class={styles.actions}>
      <Stepper
        value={formatDecimal(line.quantity)}
        unit={unitLabel(sell.productOf(line))}
        onStep={(direction) => sell.step(line, direction)}
        onType={(text) => sell.typeQuantity(line, text)}
        onCode={sell.addByCode}
        onEnter={close}
      />
      <Button
        size="sm"
        variant="soft"
        icon="pen-line"
        onClick={() => (sell.manualLineId.value = line.productId)}
      >
        Precio a mano
      </Button>
      <Button
        size="sm"
        variant="plain"
        icon="trash-2"
        onClick={() => {
          close();
          sell.remove(line);
        }}
      >
        Sacar
      </Button>
    </div>
  );
};
