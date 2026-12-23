// CU-14 RF-CC-01 RF-CC-02
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Pill } from "@modules/ui-kit/client/ui/index";
import type { CustomerSummary } from "@shared/customers/types";
import text from "@modules/ui-kit/client/theme/text.module.css";

// What a customer owes today; «Sin cuenta» for one who cannot use it, «Al día» for one who owes nothing.
export const CustomerDebt = ({ customer }: { customer: CustomerSummary }): JSX.Element => {
  if (!customer.canUseAccount)
    return (
      <Pill tone="outline" icon="receipt">
        Sin cuenta
      </Pill>
    );
  if (!customer.debt)
    return (
      <Pill tone="success" icon="circle-check">
        Al día
      </Pill>
    );
  return <span class={`${text.row} ${text.num}`}>{formatMoney(customer.debt)}</span>;
};
