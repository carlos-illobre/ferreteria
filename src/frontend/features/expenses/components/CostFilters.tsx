// CU-15 RF-RE-03
import type { JSX } from "preact";
import { ChipGroup, Help, Toolbar, useViewport } from "@modules/ui-kit/client/ui/index";
import { useExpenses } from "../useExpenses";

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
  const countOf = (category: string): number => costs.filter((cost) => cost.category === category).length;
  const used = expenses.data.categories.filter((category) => countOf(category) > 0);
  const options = [
    { value: null, label: "Todos", count: costs.length },
    ...used.map((category) => ({ value: category, label: category, count: countOf(category) })),
  ];
  return (
    <Toolbar>
      <ChipGroup<string | null>
        options={options}
        value={expenses.category.value}
        label="Categoría"
        look="stat"
        isNowrap
        onChange={expenses.pickCategory}
      />
      {!useViewport().isPhone.value && <ExpensesHelp />}
    </Toolbar>
  );
};
