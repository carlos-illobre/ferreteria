// RF-VE-18 RF-US-22: «Kilos ▾», what a product is sold by, and the button to choose it, as «Ganancia 100 % ▾». Without «Cambiar
// productos», or when the list gives the unit, only what it says. The list and its question are out of the first load (ADR-0006).
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Icon } from "@modules/ui-kit/client/ui/index";
import { saleUnitNames } from "@shared/sell/saleUnitNames";
import type { Product } from "@shared/sell/types";
import type { ChosenUnit } from "@shared/sell/unitPatch";
import { canDo } from "../Access/canDo";
import { windowsApart } from "../WindowsApart/windowsApart";
import styles from "./SaleUnitPick.module.css";

const SaleUnitFlow = windowsApart.of(
  () => import("./SaleUnitFlow"),
  (file) => file.SaleUnitFlow,
);

export interface SaleUnitPickProps {
  product: Product;
  onChoose: (chosen: ChosenUnit) => void;
}

export const SaleUnitPick = ({ product, onChoose }: SaleUnitPickProps): JSX.Element => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const { many } = saleUnitNames(product.unit);
  const isOfList = product.unit !== null && product.content === undefined;
  if (isOfList || !canDo("products.edit")) return <span class={styles.said}>{many}</span>;
  return (
    <>
      <button
        type="button"
        class={styles.pick}
        aria-label={`Se vende por: ${many}`}
        aria-haspopup="dialog"
        aria-expanded={anchor !== null}
        data-more={`Se vende por: ${many}`}
        onClick={(event) => setAnchor(anchor ? null : event.currentTarget)}
      >
        <b>{many}</b>
        <Icon name="chevron-down" size="s" class={styles.chevron} />
      </button>
      {anchor && (
        <SaleUnitFlow anchor={anchor} product={product} onChoose={onChoose} onClose={() => setAnchor(null)} />
      )}
    </>
  );
};
