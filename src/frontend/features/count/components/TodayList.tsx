// CU-11 RF-IN-11
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { List, ListItem, Thumb } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { photoTap } from "@domain/ProductPhoto/photoTap";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import { useCount } from "../useCount";
import styles from "./Side.module.css";

// What was counted today, newest first; the one just saved springs in on top.
export const TodayList = (): JSX.Element => {
  const count = useCount();
  const today = count.today.value;
  return (
    <List class={styles.list}>
      {today.map(({ productId, quantity, time }) => {
        const product = count.products.value.find(({ id }) => id === productId);
        if (!product) return null;
        return (
          <ListItem
            // Each product is once: only a new one enters; one counted again moves up.
            key={productId}
            class={styles.item}
            lead={
              <Thumb
                src={product.photoUrl}
                size="sm"
                {...photoTap(product, () => (count.photoId.value = productId))}
              />
            }
            end={
              <span
                class={`${text.row} ${text.num}`}
              >{`${formatDecimal(quantity)} ${unitLabel(product)}`}</span>
            }
          >
            <span class={`${text.row} ${styles.name}`}>{product.name}</span>
            <span class={text.quieter}>{time}</span>
          </ListItem>
        );
      })}
    </List>
  );
};
