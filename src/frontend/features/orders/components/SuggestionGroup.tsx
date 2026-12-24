// CU-12 RF-IN-07
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Button, Pill } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import type { SupplierSuggestions } from "@shared/orders/types";
import { suggestionsTotal } from "../boardItems";
import { missingText, namedOf } from "../suggestionText";
import { useOrders } from "../useOrders";
import styles from "./ToOrderCard.module.css";

export interface SuggestionGroupProps {
  group: SupplierSuggestions;
}

const SHOWN = 3;

// A supplier's products under their minimum, with «Armar» to start its order with them.
export const SuggestionGroup = ({ group }: SuggestionGroupProps): JSX.Element => {
  const orders = useOrders();
  const named = namedOf(group, SHOWN);
  const more = group.products.length - named.length;
  return (
    <div class={styles.group}>
      <div class={styles.top}>
        <Pill tone="outline">{group.supplier}</Pill>
        <span class={styles.grow}>
          <span
            class={text.quieter}
          >{`${countText(group.products.length, "producto")} · ${formatMoney(suggestionsTotal(group))}`}</span>
        </span>
        <Button variant="soft" size="sm" onClick={() => orders.openFor(group.supplier, true)}>
          Armar
        </Button>
      </div>
      <ul class={styles.items}>
        {named.map((product) => (
          <li key={product.name}>
            <span>{product.name}</span>
            <span class={text.num}>{missingText(product)}</span>
          </li>
        ))}
        {more > 0 && (
          <li>
            <span class={text.quieter}>{`y ${more} más`}</span>
          </li>
        )}
      </ul>
    </div>
  );
};
