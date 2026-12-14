// CU-06 CU-07 RF-PR-02 RF-PR-04 RF-PR-05 RF-LP-13
import type { JSX } from "preact";
import { Disclosure } from "@lib/ui/index";
import type { Product } from "@shared/sell/types";
import { BarcodeText } from "../BarcodeText/BarcodeText";
import styles from "./ProductDetail.module.css";

export interface ProductMoreProps {
  product: Product;
  // Folded at the edge of a card (false: on its own, as on the phone's page).
  isInCard?: boolean;
}

// «Más datos»: the supplier's code, the list in use, its quantity discount as written (RF-LP-13) and
// the barcode.
export const ProductMore = ({ product, isInCard = true }: ProductMoreProps): JSX.Element => (
  <Disclosure
    class={isInCard ? styles.inCard : ""}
    summary={
      <>
        Más datos<span class={styles.sumVal}>Código · lista · código de barras</span>
      </>
    }
  >
    <dl class={styles.facts}>
      <dt>Código</dt>
      <dd>{product.code}</dd>
      <dt>Lista</dt>
      <dd>{`${product.supplier} · ${product.listDate}`}</dd>
      {product.quantityNote && (
        <>
          <dt>Por cantidad</dt>
          <dd>
            {`«${product.quantityNote}» `}
            <span class={styles.quieter}>(así dice la lista)</span>
          </dd>
        </>
      )}
      <dt>Código de barras</dt>
      <dd>
        <BarcodeText code={product.barcode} />
      </dd>
    </dl>
  </Disclosure>
);
