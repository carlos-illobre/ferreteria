// CU-15 RF-RE-03
import type { JSX } from "preact";
import { ActionBar, Card, CardBody, CountUp, Disclosure, Hero } from "@lib/ui/index";
import { formatMoney } from "@lib/format/formatMoney";
import { isTax } from "@shared/expenses/isTax";
import { sumAmounts } from "@shared/expenses/sumAmounts";
import { useExpenses } from "../useExpenses";
import { AddCostButton } from "./AddCostButton";
import { ByCategory } from "./ByCategory";
import { CostFilters } from "./CostFilters";
import { CostList } from "./CostList";
import { NoCosts } from "./NoCosts";
import { ToConfirm } from "./ToConfirm";
import styles from "./ExpensesPhone.module.css";

const MonthHero = (): JSX.Element => {
  const { costs, data } = useExpenses();
  return (
    <Card>
      <CardBody>
        <Hero
          label={`Costos fijos de ${data.monthName}`}
          note={`Impuestos pagados ${formatMoney(sumAmounts(costs.value.filter(isTax)))}`}
        >
          <CountUp value={sumAmounts(costs.value)} />
        </Hero>
      </CardBody>
    </Card>
  );
};

// The phone: the month's total on top, then what to confirm, the filters and the costs; the main action
// in the bar above the bottom one (docs/ux/maqueta/phone/expenses).
export const ExpensesPhone = (): JSX.Element => {
  const expenses = useExpenses();
  return (
    <div class={styles.stack}>
      <MonthHero />
      <Card>
        <CardBody>
          <ToConfirm />
          {expenses.costs.value.length > 0 && (
            <Disclosure summary="Por categoría">
              <ByCategory />
            </Disclosure>
          )}
        </CardBody>
      </Card>
      <CostFilters />
      {expenses.shown.value.length ? <CostList /> : <NoCosts />}
      <ActionBar>
        <AddCostButton />
      </ActionBar>
    </div>
  );
};
