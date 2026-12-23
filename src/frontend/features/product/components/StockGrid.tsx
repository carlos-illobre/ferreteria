// CU-07 RF-IN-02 RF-IN-06 RF-IN-07
import type { ComponentChildren, JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { CountUp, MiniStat } from "@modules/ui-kit/client/ui/index";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { Product } from "@shared/sell/types";
import { useProductRecord } from "../useProductRecord";
import styles from "./card.module.css";

export interface StockGridProps {
  // With where it is and when it was counted (the computer; the phone shows them under «Datos»).
  isFull?: boolean;
}

const Big = ({ children }: { children: ComponentChildren }): JSX.Element => (
  <span class={`${styles.number} ${text.num}`}>{children}</span>
);

// How many there are, counting up as it appears.
const Have = ({ product }: { product: Product }): JSX.Element => {
  if (!product.isCounted || product.stock === null) return <Big>Sin contar</Big>;
  return (
    <Big>
      <CountUp value={product.stock} isPlain />
      {` ${unitLabel(product)}`}
    </Big>
  );
};

const Place = (): JSX.Element => {
  const { location, countedAt } = useProductRecord().file.value;
  return (
    <>
      <MiniStat label="Ubicación">
        <span class={text.row}>{location ?? "Sin ubicación"}</span>
      </MiniStat>
      <MiniStat label="Contado">
        <span class={text.row}>{countedAt ?? "Nunca"}</span>
      </MiniStat>
    </>
  );
};

// How many there are and the minimum, in boxes.
export const StockGrid = ({ isFull }: StockGridProps): JSX.Element => {
  const { product, minStock } = useProductRecord().file.value;
  return (
    <div class={styles.grid}>
      <MiniStat label="Hay">
        <Have product={product} />
      </MiniStat>
      <MiniStat label="Mínimo">
        <Big>{minStock === null ? "—" : `${formatDecimal(minStock)} ${unitLabel(product)}`}</Big>
      </MiniStat>
      {isFull && <Place />}
    </div>
  );
};
