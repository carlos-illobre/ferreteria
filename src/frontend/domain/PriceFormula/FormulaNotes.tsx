// Under the formula: the price the supplier suggests (RF-PR-09) and the last manual one (RF-PR-05, RF-PR-10).
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Icon } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import styles from "./PriceFormula.module.css";

export interface FormulaNotesProps {
  product: Product;
}

export const FormulaNotes = ({ product }: FormulaNotesProps): JSX.Element => {
  const { supplierSuggestedPrice: suggested, lastManualPrice: manual } = product;
  return (
    <>
      {suggested !== null && (
        <div class={styles.note}>
          <Icon name="tag" size="s" />
          <span>
            {`Sugerido por ${product.supplier}: `}
            <b>{formatMoney(suggested)}</b>
          </span>
        </div>
      )}
      {manual && (
        <div class={styles.note}>
          <Icon name="pen-line" size="s" />
          <span>
            {"Último a mano: "}
            <b>{formatMoney(manual.price)}</b>
            {` · ${manual.date} · ${manual.by}`}
          </span>
        </div>
      )}
    </>
  );
};
