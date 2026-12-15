// CU-07 CU-08 RF-IN-02 RF-IN-07 RF-IN-08
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Button, Help, Icon, Notice, Pill } from "@lib/ui/index";
import { isBelowMinStock } from "@shared/catalog/isBelowMinStock";
import { useProduct } from "../useProduct";
import { ProductCard } from "./ProductCard";
import { StockGrid } from "./StockGrid";
import styles from "./card.module.css";

const StockHelp = (): JSX.Element => (
  <Help title="El stock">
    <p>
      <b>Inventariado</b> quiere decir que ya se contó al menos una vez: el número es confiable.
    </p>
    <p>Cada venta descuenta sola y cada mercadería recibida suma sola.</p>
    <p>
      Cuando baja del <b>mínimo</b>, aparece sugerido en el pedido al proveedor.
    </p>
  </Help>
);

const StateLabel = (): JSX.Element => {
  const { countedAt } = useProduct().file.value;
  if (countedAt === null) return <Pill>Sin contar</Pill>;
  return (
    <Pill tone="success" icon="circle-check">
      Inventariado
    </Pill>
  );
};

// RF-IN-07: under its minimum, it is suggested in the next order.
export const BelowMin = (): JSX.Element | null => {
  const { product, ...place } = useProduct().file.value;
  if (!isBelowMinStock(product.isCounted ? product.stock : null, place)) return null;
  return (
    <Notice tone="urgent" icon="triangle-alert" isInline>
      Está por debajo del mínimo: sugerido en el próximo pedido
    </Notice>
  );
};

// How many there are, the minimum, where it is and when it was counted; count it or write units off.
export const StockCard = (): JSX.Element => {
  const state = useProduct();
  const navigate = useNavigate();
  return (
    <ProductCard title="Stock" head={[<StateLabel key="s" />, <StockHelp key="h" />]}>
      <div class={styles.body}>
        <StockGrid isFull />
        <BelowMin />
        <div class={styles.row}>
          <Button variant="soft" size="sm" class={styles.grow} onClick={() => navigate("/count")}>
            <Icon name="clipboard-check" size="s" />
            Contar
          </Button>
          <Button
            variant="plain"
            size="sm"
            class={styles.grow}
            onClick={() => (state.isWritingOff.value = true)}
          >
            <Icon name="package-minus" size="s" />
            Dar de baja
          </Button>
        </div>
      </div>
    </ProductCard>
  );
};
