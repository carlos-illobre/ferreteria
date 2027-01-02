// CU-16 RF-RE-06
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { GroupHead } from "@modules/ui-kit/client/ui/index";
import { sellerFigures } from "../sellerFigures";
import { useReports } from "../useReports";
import styles from "./BusinessPanel.module.css";
import { ShareRow } from "./ShareRow";

// What each person sold in the period; nothing while not more than one did.
export const SellerShares = (): JSX.Element | null => {
  const { bySeller, sales } = useReports().report.value;
  if (!bySeller) return null;
  return (
    <>
      <GroupHead class={styles.second}>Por quién vendió</GroupHead>
      {bySeller.sellers.map((seller) => (
        <div key={seller.id}>
          <ShareRow
            name={<span class={styles.seller}>{seller.name}</span>}
            {...{ amount: seller.amount, share: sales ? seller.amount / sales : 0, scale: 100 }}
          />
          <div class={text.quieter}>{sellerFigures(seller)}</div>
        </div>
      ))}
      {bySeller.unknown > 0 && (
        <div class={text.quieter}>
          {`De ${formatMoney(bySeller.unknown)} no se sabe quién vendió: se cargó del papel o es de antes de que se anotara.`}
        </div>
      )}
    </>
  );
};
