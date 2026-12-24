// CU-09
// RF-VE-04: «Cómo paga», with its help.
import type { JSX } from "preact";
import { GroupHead, Help } from "@modules/ui-kit/client/ui/index";
import { PaymentPick } from "./PaymentPick";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./PayCard.module.css";

export const PaymentGroup = (): JSX.Element => (
  <div class={styles.group}>
    <div class={styles.head}>
      <GroupHead as="span" isFlush class={text.grow}>
        Cómo paga
      </GroupHead>
      <Help title="Medio de pago" width={320}>
        <p>
          Tocá cómo paga el cliente. Cada medio muestra <b>cuánto se le cobra</b>, ya con su recargo si tiene.
        </p>
        <p>
          Con <b>cuenta corriente</b> hay que elegir el cliente: la deuda queda a precio del día en que se
          pague.
        </p>
      </Help>
    </div>
    <PaymentPick />
  </div>
);
