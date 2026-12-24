// CU-14 RF-CC-05
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { GroupHead, Meter, Pill } from "@modules/ui-kit/client/ui/index";
import { imputePayment, type Imputation } from "@shared/customers/imputePayment";
import { useAccount } from "../useAccount";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./PayForm.module.css";

const State = ({ debt, paid }: Imputation): JSX.Element => {
  if (debt - paid < 0.5) return <Pill tone="success">Pagada</Pill>;
  if (paid) return <span class={styles.pays}>{`Paga ${formatMoney(paid)}`}</span>;
  return <span class={text.quieter}>Sigue debiendo</span>;
};

// Which purchases the payment pays, oldest first: full ones say «Pagada», the next one how much.
export const ImputeList = (): JSX.Element => {
  const store = useAccount();
  const imputed = imputePayment(store.purchases.value, store.amount.value ?? 0);
  return (
    <div class={styles.impute}>
      <GroupHead isFlush>Cómo se descuenta</GroupHead>
      {imputed.map((purchase) => (
        <div key={purchase.date}>
          <div class={styles.purchase}>
            <span class={text.quiet}>{`Compra del ${purchase.date}`}</span>
            <span class={styles.pays}>
              <State {...purchase} />
            </span>
          </div>
          <Meter
            value={Math.round((100 * purchase.paid) / (purchase.debt || 1))}
            label={`Compra del ${purchase.date}`}
          />
        </div>
      ))}
    </div>
  );
};
