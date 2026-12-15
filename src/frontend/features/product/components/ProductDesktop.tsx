// CU-07 CU-08
import type { JSX } from "preact";
import { useProductRecord } from "../useProductRecord";
import { HistoryCard } from "./HistoryCard";
import { ListDataCard } from "./ListDataCard";
import { PriceCard } from "./PriceCard";
import { StatusNotice } from "./StatusNotice";
import { StockCard } from "./StockCard";
import styles from "./ProductDesktop.module.css";

// Three columns, all in sight: the price, the stock with its history, and the list's data
// (docs/ux/maqueta/desktop/product).
export const ProductDesktop = (): JSX.Element => {
  const isListed = useProductRecord().file.value.status === "listed";
  return (
    <>
      <StatusNotice />
      <div class={`${styles.pd} ${isListed ? "" : styles.withNotice}`}>
        <div class={styles.col}>
          <PriceCard />
        </div>
        <div class={`${styles.col} ${styles.two}`}>
          <StockCard />
          <HistoryCard />
        </div>
        <div class={styles.col}>
          <ListDataCard />
        </div>
      </div>
    </>
  );
};
