// CU-15 RF-RE-03
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { ActionBar, Card, CardBody, CountUp, Disclosure, Hero, Stack } from "@modules/ui-kit/client/ui/index";
import { isTax } from "@shared/expenses/isTax";
import { sumAmounts } from "@shared/expenses/sumAmounts";
import { useExpenses } from "../useExpenses";
import { AddCostButton } from "./AddCostButton";
import { ByCategory } from "./ByCategory";
import { CostFilters } from "./CostFilters";
import { CostList } from "./CostList";
import { ExpensesBoard } from "./ExpensesBoard";
import { NoCosts } from "./NoCosts";
import { ToConfirm } from "./ToConfirm";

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

const Categories = (): JSX.Element => (
  <Disclosure summary="Por categoría">
    <ByCategory />
  </Disclosure>
);

// What to confirm and «Por categoría»; on the board (its own column to confirm) only the fold, bare like
// the other phone folds, and none with nothing paid yet.
const SideCard = ({ isBoard }: { isBoard: boolean }): JSX.Element | null => {
  const hasCosts = useExpenses().costs.value.length > 0;
  if (isBoard) return hasCosts ? <Categories /> : null;
  return (
    <Card>
      <CardBody>
        <ToConfirm />
        {hasCosts && <Categories />}
      </CardBody>
    </Card>
  );
};

const Costs = ({ isBoard }: { isBoard: boolean }): JSX.Element => {
  const hasCosts = useExpenses().shown.value.length > 0;
  if (isBoard)
    return (
      <div data-view-pane>
        <ExpensesBoard />
      </div>
    );
  return <div data-view-pane>{hasCosts ? <CostList /> : <NoCosts />}</div>;
};

// The phone: the month's total on top, then what to confirm (on the board, its own column), the filters
// and the costs; the main action in the bar above the bottom one.
export const ExpensesPhone = ({ isBoard }: { isBoard: boolean }): JSX.Element => {
  return (
    <Stack isOneColumn>
      <MonthHero />
      <SideCard isBoard={isBoard} />
      <CostFilters />
      <Costs isBoard={isBoard} />
      <ActionBar>
        <AddCostButton />
      </ActionBar>
    </Stack>
  );
};
