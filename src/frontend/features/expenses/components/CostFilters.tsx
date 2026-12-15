// CU-15 RF-RE-03
import type { JSX } from "preact";
import { Help, StatPill, useViewport } from "@lib/ui/index";
import { useExpenses } from "../useExpenses";
import styles from "./CostFilters.module.css";

const ExpensesHelp = (): JSX.Element => (
  <Help title="Costos fijos" width={360}>
    <p>
      Lo que cuesta tener el negocio abierto, se venda o no: alquiler, sueldos, servicios, impuestos y otros.
      Con esto se calcula cuánto se gana de verdad.
    </p>
    <p>
      Las <b>facturas de los proveedores</b> (lo que se compra para vender) no van acá: están en{" "}
      <b>Mercadería › Facturas</b>.
    </p>
  </Help>
);

// «Todos» and the categories that have costs this month, each with how many.
export const CostFilters = (): JSX.Element => {
  const expenses = useExpenses();
  const costs = expenses.costs.value;
  const used = expenses.data.categories.filter((category) =>
    costs.some((cost) => cost.category === category),
  );
  const isPhone = useViewport().isPhone.value;
  return (
    <div class={styles.tools}>
      <div class={styles.pills}>
        <StatPill
          label="Todos"
          count={costs.length}
          isSelected={!expenses.category.value}
          onClick={() => expenses.pickCategory(null)}
        />
        {used.map((category) => (
          <StatPill
            key={category}
            label={category}
            count={costs.filter((cost) => cost.category === category).length}
            isSelected={expenses.category.value === category}
            onClick={() => expenses.pickCategory(category)}
          />
        ))}
      </div>
      {!isPhone && <ExpensesHelp />}
    </div>
  );
};
