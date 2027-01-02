// CU-09 RF-PR-13: a line of the sale in the computer's table.
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Button, Stepper, TableCell, TableRow, useFlash } from "@modules/ui-kit/client/ui/index";
import { SaleUnitPick } from "@domain/SaleUnit/SaleUnitPick";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import { LinePrice } from "./LinePrice";
import { LineProduct } from "./LineProduct";
import { OldPrice } from "./OldPrice";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./LinesTable.module.css";

export interface LineRowProps {
  line: SaleLine;
  isSelected: boolean;
  isLatest: boolean;
}

// RF-PR-13: the amount the device showed, when the server's price changed.
const useOldAmount = (line: SaleLine): number | undefined => {
  const old = useSell().oldPrices.value[line.productId];
  return old === undefined ? undefined : old * line.quantity;
};

// A click on the row (not on its buttons, fields or photo) selects it.
const useAmount = (line: SaleLine): string => {
  const unitPrice = useSell().unitPrice(line);
  return unitPrice === null ? "—" : formatMoney(unitPrice * line.quantity);
};

const isOnControl = (event: MouseEvent): boolean =>
  (event.target as Element).closest("button, input, [role='button']") !== null;

const RemoveButton = ({ line }: Pick<LineRowProps, "line">): JSX.Element => {
  const sell = useSell();
  return (
    <span class={styles.acts}>
      <Button
        variant="plain"
        size="sm"
        isIcon
        label="Sacar"
        tip="Sacar de la venta"
        icon="trash-2"
        data-shortcut="sell.remove"
        onClick={() => sell.remove(line)}
      />
    </span>
  );
};

// RF-VE-18: with what it is sold by under it.
const Quantity = ({ line }: Pick<LineRowProps, "line">): JSX.Element => {
  const sell = useSell();
  return (
    <>
      <Stepper
        class={styles.qty}
        data-shortcut="sell.quantity"
        value={formatDecimal(line.quantity)}
        unit={unitLabel(sell.productOf(line))}
        onStep={(direction) => sell.step(line, direction)}
        onType={(text) => sell.typeQuantity(line, text)}
        onCode={sell.addByCode}
      />
      <span class={styles.unit}>
        <SaleUnitPick product={sell.productOf(line)} onChoose={(chosen) => sell.chooseUnit(line, chosen)} />
      </span>
    </>
  );
};

export const LineRow = ({ line, isSelected, isLatest }: LineRowProps): JSX.Element => {
  const sell = useSell();
  const amount = useAmount(line);
  const flash = useFlash<HTMLTableCellElement>(amount);
  return (
    <TableRow
      isOpen={isSelected}
      isLatest={isLatest}
      isWhole
      onClick={(event) => isOnControl(event) || sell.select(line)}
    >
      <TableCell isLead>
        <LineProduct line={line} />
      </TableCell>
      <TableCell>
        <Quantity line={line} />
      </TableCell>
      <TableCell isRight class={text.num}>
        <span class={`${styles.which} ${text.quieter}`}>Precio por unidad</span>
        <LinePrice line={line} />
      </TableCell>
      <TableCell ref={flash} class={`${styles.amount} ${text.row} ${text.num}`} data-keep>
        <span class={`${styles.which} ${text.quieter}`}>Precio total</span>
        <OldPrice value={useOldAmount(line)} class={styles.oldAmount} />
        {amount}
      </TableCell>
      <TableCell>
        <RemoveButton line={line} />
      </TableCell>
    </TableRow>
  );
};
