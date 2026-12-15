// CU-07 CU-08 RF-IN-02 RF-IN-07 RF-IN-08
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@lib/theme/text.module.css";
import { Button, Card, CardBody, Help, Notice, Pill } from "@lib/ui/index";
import { isBelowMinStock } from "@shared/catalog/isBelowMinStock";
import { useProductRecord } from "../useProductRecord";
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
  const { countedAt } = useProductRecord().file.value;
  if (countedAt === null) return <Pill>Sin contar</Pill>;
  return (
    <Pill tone="success" icon="circle-check">
      Inventariado
    </Pill>
  );
};

// RF-IN-07: under its minimum, it is suggested in the next order.
export const BelowMin = (): JSX.Element | null => {
  const { product, ...place } = useProductRecord().file.value;
  if (!isBelowMinStock(product.isCounted ? product.stock : null, place)) return null;
  return (
    <Notice tone="urgent" icon="triangle-alert" isInline>
      Está por debajo del mínimo: sugerido en el próximo pedido
    </Notice>
  );
};

// How many there are, the minimum, where it is and when it was counted; count it or write units off.
export const StockCard = (): JSX.Element => {
  const record = useProductRecord();
  const navigate = useNavigate();
  const help = (
    <>
      <StateLabel />
      <StockHelp />
    </>
  );
  return (
    <Card title="Stock" help={help} isHeadTight isFill isPop>
      <CardBody isScroll>
        <StockGrid isFull />
        <BelowMin />
        <div class={styles.row}>
          <Button
            variant="soft"
            size="sm"
            icon="clipboard-check"
            class={text.grow}
            onClick={() => navigate("/count")}
          >
            Contar
          </Button>
          <Button
            variant="plain"
            size="sm"
            icon="package-minus"
            class={text.grow}
            onClick={() => (record.isWritingOff.value = true)}
          >
            Dar de baja
          </Button>
        </div>
      </CardBody>
    </Card>
  );
};
