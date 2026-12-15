// CU-11 RF-IN-11
import type { JSX } from "preact";
import { formatDecimal } from "@lib/format/formatDecimal";
import { List, ListItem, Thumb } from "@lib/ui/index";
import text from "@lib/theme/text.module.css";
import { photoLabels } from "@domain/ProductPhoto/photoLabels";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import { useCount } from "../useCount";
import styles from "./Side.module.css";

// What was counted today, newest first; the one just saved springs in on top.
export const TodayList = (): JSX.Element => {
  const count = useCount();
  const today = count.today.value;
  return (
    <List class={styles.list}>
      {today.map(({ productId, quantity, time }, index) => {
        const product = count.products.value.find(({ id }) => id === productId);
        if (!product) return null;
        return (
          <ListItem
            // Counted rows keep their key: only a new one enters.
            key={today.length - index}
            class={styles.item}
            lead={
              <Thumb
                src={product.photoUrl}
                size="sm"
                {...photoLabels(product)}
                onClick={() => (count.photoId.value = productId)}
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
