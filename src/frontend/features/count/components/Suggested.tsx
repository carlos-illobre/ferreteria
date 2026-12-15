// CU-11 RF-IN-13
import type { JSX } from "preact";
import { GoRow } from "@lib/ui/index";
import { useCount } from "../useCount";
import styles from "./Found.module.css";

// RF-IN-13: the best sellers not counted yet; tapping one opens it to count it, its name flying into
// the card's.
export const Suggested = (): JSX.Element => {
  const count = useCount();
  const products = count.products.value;
  const current = count.productId.value;
  return (
    <>
      {count.data.suggestions.map(({ productId, area, sales }) => {
        const product = products.find(({ id }) => id === productId);
        if (!product || product.isCounted || product.id === current) return null;
        return (
          <GoRow
            key={productId}
            icon={count.data.icons[productId] ?? "package"}
            class={styles.goRow}
            detail={`${area} · ${sales} ventas`}
            onClick={() => count.open(product, document.querySelector(`[data-go-name="${productId}"]`))}
          >
            <span data-go-name={productId}>{product.name}</span>
          </GoRow>
        );
      })}
    </>
  );
};
