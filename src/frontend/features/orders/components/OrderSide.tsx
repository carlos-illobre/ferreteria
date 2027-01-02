// CU-12 RF-CO-01 RF-CO-05 RF-CO-06
import type { JSX } from "preact";
import { Card, CardBody, Help, Pill, Tile } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { lateLook, statusLook } from "../orderLook";
import { madeText } from "../orderStatusText";
import { useOrder } from "../useOrder";
import { OrderDiscount } from "./OrderDiscount";
import { OrderFoot } from "./OrderFoot";
import { OrderTotals } from "./OrderTotals";
import { OrderWhen } from "./OrderWhen";
import styles from "./OrderSide.module.css";

const Head = (): JSX.Element => {
  const order = useOrder();
  const look = order.isLate.value ? lateLook : statusLook(order.order.value.status);
  return (
    <>
      <Tile icon="truck" />
      <div class={styles.who}>
        <h2 class={text.section}>{order.order.value.supplier}</h2>
        <div class={text.quieter}>{madeText(order.order.value, order.settings.today)}</div>
      </div>
      {/* Inline: it sits on the text's baseline. */}
      <span>
        <Pill tone={look.tone} icon={look.icon}>
          {look.label}
        </Pill>
      </span>
    </>
  );
};

// RF-CO-05: the ones of the whole order, preloaded with the last ones used with the supplier.
const Discount = (): JSX.Element => {
  const { supplier } = useOrder().order.value;
  return (
    <div class={styles.group}>
      <h3 class={`${text.section} ${styles.label}`}>
        Descuento del pedido
        <Help title="El descuento" width={340}>
          <p>
            Lo que {supplier} nos descuenta sobre su lista, para todos los renglones. Si son varios, uno sobre
            otro, escribilos así: <b>10+5+3</b>.
          </p>
          <p>Si un producto tiene otro descuento, cambialo en su renglón: reemplaza al del pedido.</p>
          <p>
            Este descuento se usa después para calcular el <b>precio de venta</b>.
          </p>
        </Help>
      </h3>
      <OrderDiscount />
    </div>
  );
};

// The order's card: who and its state, the discount, the day it arrives, the totals and what comes next.
export const OrderSide = (): JSX.Element => {
  const { status, supplier } = useOrder().order.value;
  const hint = status === "draft" ? `Mandáselo a ${supplier} como siempre y después marcalo acá` : undefined;
  return (
    <Card
      tag="aside"
      head={<Head />}
      isHeadTight
      isFill
      isPop
      isFootStacked
      foot={<OrderFoot />}
      footHint={hint}
    >
      <CardBody gap="s4" isScroll>
        <OrderWhen />
        <Discount />
        <OrderTotals hasSteps />
      </CardBody>
    </Card>
  );
};
