// CU-09 step 5: the sale was charged and the stock discounted; the next one starts empty.
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { Button, Card, CountUp, Icon, Pill } from "@modules/ui-kit/client/ui/index";
import { useSell } from "../useSell";
import text from "@modules/ui-kit/client/theme/text.module.css";
import payCard from "./PayCard.module.css";
import styles from "./DoneCard.module.css";

export const DoneCard = (): JSX.Element => {
  const sell = useSell();
  const cash = sell.data.paymentMethods.find(({ id }) => id === "cash") ?? sell.payment.value;
  const lines = countText(sell.lines.value.length, "renglón", { many: "renglones" });
  return (
    <Card tag="aside" isPop class={payCard.card}>
      <div class={styles.done}>
        <div class={styles.badge}>
          <Icon name="circle-check" size="xl" />
        </div>
        <div class={`${text.section} ${styles.title}`}>Venta cobrada</div>
        <div class={`${styles.total} ${text.num}`}>
          <CountUp value={sell.totalWith(cash).total} />
        </div>
        <div class={text.quiet}>{`Efectivo · Factura B · ${lines}`}</div>
        <Pill tone="success" icon="package-minus">
          El stock ya se descontó
        </Pill>
      </div>
      <div class={payCard.foot}>
        <Button
          variant="primary"
          size="lg"
          isBlock
          icon="plus"
          data-shortcut="sell.charge"
          onClick={sell.startOver}
        >
          Empezar otra venta
        </Button>
      </div>
    </Card>
  );
};
