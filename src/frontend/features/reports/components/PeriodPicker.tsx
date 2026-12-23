// CU-16 RF-RE-01
import type { JSX } from "preact";
import { Segmented } from "@modules/ui-kit/client/ui/index";
import type { ReportPeriod } from "@shared/reports/types";
import { useReports } from "../useReports";

const periods: { value: ReportPeriod; label: string }[] = [
  { value: "day", label: "Día" },
  { value: "week", label: "Semana" },
  { value: "month", label: "Mes" },
  { value: "year", label: "Año" },
];

// Every number and the chart change together with the period.
export const PeriodPicker = ({ isBlock = false }: { isBlock?: boolean }): JSX.Element => {
  const { period } = useReports();
  return (
    <Segmented
      label="Período"
      options={periods}
      value={period.value}
      isBlock={isBlock}
      onChange={(value) => (period.value = value)}
    />
  );
};
