// CU-11 RF-IN-13
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { GoRow } from "@modules/ui-kit/client/ui/index";
import type { CountSuggestion } from "@shared/count/types";
import { useCount } from "../useCount";
import styles from "./Found.module.css";

// «Pasillo 4 · 46 ventas»; without a location, only the sales («1 venta»).
const detailOf = ({ area, sales }: CountSuggestion): string =>
  area ? `${area} · ${countText(sales, "venta")}` : countText(sales, "venta");

// RF-IN-13: the best sellers not counted yet; tapping one opens it to count it.
export const Suggested = (): JSX.Element => {
  const count = useCount();
  const products = count.products.value;
  const current = count.productId.value;
  return (
    <>
      {count.data.suggestions.map((suggestion) => {
        const { productId } = suggestion;
        const product = products.find(({ id }) => id === productId);
        if (!product || product.isCounted || product.id === current) return null;
        return (
          <GoRow
            key={productId}
            icon={count.data.icons[productId] ?? "package"}
            class={styles.goRow}
            detail={detailOf(suggestion)}
            onClick={() => count.open(product)}
          >
            {product.name}
          </GoRow>
        );
      })}
    </>
  );
};
