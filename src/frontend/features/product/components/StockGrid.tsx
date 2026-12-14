// CU-07 RF-IN-02 RF-IN-06 RF-IN-07
import type { ComponentChildren, JSX } from "preact";
import { formatDecimal } from "@lib/format/formatDecimal";
import { CountUp } from "@lib/ui/index";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { Product } from "@shared/sell/types";
import { useProduct } from "../useProduct";
import styles from "./card.module.css";
import grid from "./StockGrid.module.css";

export interface StockGridProps {
  // With where it is and when it was counted (the computer; the phone shows them under «Datos»).
  isFull?: boolean;
}

const Box = ({ label, children }: { label: string; children: ComponentChildren }): JSX.Element => (
  <div class={styles.box}>
    <span class={grid.quieter}>{label}</span>
    {children}
  </div>
);

const Big = ({ children }: { children: ComponentChildren }): JSX.Element => (
  <span class={`${styles.number} ${grid.num}`}>{children}</span>
);

// How many there are, counting up as it appears (docs/ux/maqueta product.html data-count).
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
  const { location, countedAt } = useProduct().file.value;
  return (
    <>
      <Box label="Ubicación">
        <span class={grid.row}>{location ?? "Sin ubicación"}</span>
      </Box>
      <Box label="Contado">
        <span class={grid.row}>{countedAt ?? "Nunca"}</span>
      </Box>
    </>
  );
};

// How many there are and the minimum, in boxes.
export const StockGrid = ({ isFull }: StockGridProps): JSX.Element => {
  const { product, minStock } = useProduct().file.value;
  return (
    <div class={styles.grid}>
      <Box label="Hay">
        <Have product={product} />
      </Box>
      <Box label="Mínimo">
        <Big>{minStock === null ? "—" : `${formatDecimal(minStock)} ${unitLabel(product)}`}</Big>
      </Box>
      {isFull && <Place />}
    </div>
  );
};
