// RF-VE-18: choosing what a product is sold by: the list of units and, for the ones that are measured, how much of it what the supplier's list
// says brings. Going back to units asks nothing, but when the stock counted changes with it.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Icon, Popover } from "@modules/ui-kit/client/ui/index";
import { productUnits } from "@shared/sell/productUnits";
import { saleUnits } from "@shared/sell/saleUnits";
import type { Product, SaleUnit } from "@shared/sell/types";
import type { ChosenUnit } from "@shared/sell/unitPatch";
import { BackToUnits } from "./BackToUnits";
import { ContentQuestion } from "./ContentQuestion";
import styles from "./SaleUnitFlow.module.css";

export interface SaleUnitFlowProps {
  anchor: HTMLElement;
  product: Product;
  onChoose: (chosen: ChosenUnit) => void;
  onClose: () => void;
}

const byList: ChosenUnit = { unit: null, content: null };

const UnitList = ({ now, onPick }: { now: SaleUnit | null; onPick: (unit: SaleUnit | null) => void }) => (
  <div class={styles.list} role="radiogroup" aria-label="Se vende por" data-mark-start="">
    {saleUnits.map(({ unit, many }) => (
      <button
        key={many}
        type="button"
        role="radio"
        aria-checked={unit === now}
        class={styles.option}
        onClick={() => onPick(unit)}
      >
        {many}
        {unit === now && <Icon name="check" size="s" />}
      </button>
    ))}
  </div>
);

const isStockMoved = (product: Product): boolean =>
  product.isCounted && Boolean(product.stock) && productUnits(product, byList) !== 1;

export const SaleUnitFlow = ({ anchor, product, onChoose, onClose }: SaleUnitFlowProps): JSX.Element => {
  // undefined: nothing picked yet.
  const [picked, setPicked] = useState<SaleUnit | null | undefined>(undefined);
  const choose = (chosen: ChosenUnit): void => {
    onClose();
    onChoose(chosen);
  };
  const pick = (unit: SaleUnit | null): void => {
    if (unit === null && product.unit === null) onClose();
    else if (unit === null && !isStockMoved(product)) choose(byList);
    else setPicked(unit);
  };
  if (picked === undefined)
    return (
      <Popover anchor={anchor} width={190} onClose={onClose}>
        <UnitList now={product.unit} onPick={pick} />
      </Popover>
    );
  if (picked === null)
    return <BackToUnits product={product} onAccept={() => choose(byList)} onClose={onClose} />;
  return <ContentQuestion product={product} unit={picked} onAccept={choose} onClose={onClose} />;
};
