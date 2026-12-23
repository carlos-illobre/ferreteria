// CU-16 RF-RE-02 RF-RE-03
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Money, Stack, StepList, StepRow } from "@modules/ui-kit/client/ui/index";
import { grossMargin } from "@shared/reports/grossMargin";
import { periodResult } from "@shared/reports/periodResult";
import { useReports } from "../useReports";

const minus = (amount: number): string => `− ${formatMoney(amount)}`;

// «Ganancia estimada»: what was sold, minus what the goods cost, and the margin it leaves.
export const ProfitSteps = (): JSX.Element => {
  const report = useReports().report.value;
  const margin = grossMargin(report);
  return (
    <Stack gap="s3">
      <StepList>
        <StepRow label="Ventas" amount={formatMoney(report.sales)} />
        <StepRow label="Costo de la mercadería" amount={minus(report.sales - report.profit)} />
        <StepRow label="Ganancia estimada" amount={<Money value={report.profit} />} isTotal />
      </StepList>
      {margin !== null && (
        <p class={text.quiet}>{`Margen bruto: ${formatPercent(margin, { decimals: 1 })} de lo vendido.`}</p>
      )}
      <p class={text.quieter}>
        El costo de cada producto es el de la lista del proveedor, con el descuento del último pedido.
      </p>
    </Stack>
  );
};

// «Resultado»: the estimated profit minus the period's fixed costs, by category.
export const ResultSteps = (): JSX.Element => {
  const report = useReports().report.value;
  const byCategory = report.fixedCostsByCategory;
  return (
    <Stack gap="s3">
      <StepList>
        <StepRow label="Ganancia estimada" amount={<Money value={report.profit} />} />
        {byCategory.map(({ category, amount }) => (
          <StepRow key={category} label={category} amount={minus(amount)} />
        ))}
        {!byCategory.length && <StepRow label="Sin costos fijos" amount={minus(0)} />}
        <StepRow label="Resultado" amount={<Money value={periodResult(report)} />} isTotal />
      </StepList>
      <p class={text.quieter}>Es una estimación, no un balance contable.</p>
    </Stack>
  );
};
