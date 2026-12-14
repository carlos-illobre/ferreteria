import type { JSX } from "preact";
import { formatDecimal } from "@lib/format/formatDecimal";
import { formatMoney } from "@lib/format/formatMoney";
import { Button, Icon, Stepper, useFlash } from "@lib/ui/index";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import { LinePrice } from "./LinePrice";
import { LineProduct } from "./LineProduct";
import text from "./sellText.module.css";
import styles from "./LinesTable.module.css";

export interface LineRowProps {
  line: SaleLine;
  isSelected: boolean;
}

// A click on the row (not on its buttons, fields or photo) selects it.
const useAmount = (line: SaleLine): string => {
  const unitPrice = useSell().unitPrice(line);
  return unitPrice === null ? "—" : formatMoney(unitPrice * line.quantity);
};

const isOnControl = (event: MouseEvent): boolean =>
  (event.target as Element).closest("button, input, [role='button']") !== null;

export const LineRow = ({ line, isSelected }: LineRowProps): JSX.Element => {
  const sell = useSell();
  const amount = useAmount(line);
  const flash = useFlash<HTMLTableCellElement>(amount);
  return (
    <tr class={isSelected ? styles.isOpen : ""} onClick={(event) => isOnControl(event) || sell.select(line)}>
      <td>
        <LineProduct line={line} />
      </td>
      <td>
        <Stepper
          class={styles.qty}
          value={formatDecimal(line.quantity)}
          unit={unitLabel(sell.productOf(line))}
          onStep={(direction) => sell.step(line, direction)}
        />
      </td>
      <td class={`${styles.r} ${text.num}`}>
        <LinePrice line={line} />
      </td>
      <td ref={flash} class={`${styles.r} ${text.row} ${text.num}`} data-keep>
        {amount}
      </td>
      <td>
        <span class={styles.acts}>
          <Button
            variant="plain"
            size="sm"
            isIcon
            label="Sacar"
            tip="Sacar de la venta"
            onClick={() => sell.remove(line)}
          >
            <Icon name="trash-2" size="s" />
          </Button>
        </span>
      </td>
    </tr>
  );
};
