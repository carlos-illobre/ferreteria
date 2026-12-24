// P-21 RF-AU-10 RF-AU-19: everything, only what was done, or only what was not.
import type { JSX } from "preact";
import { Segmented } from "@modules/ui-kit/client/ui/index";
import type { ActivityOutcome } from "@shared/audit/types";
import { useActivity } from "../useActivity";

const options: { value: ActivityOutcome; label: string }[] = [
  { value: "all", label: "Todo" },
  { value: "done", label: "Hecho" },
  { value: "rejected", label: "No se hizo" },
];

export const OutcomeFilter = ({ isBlock }: { isBlock?: boolean }): JSX.Element => {
  const store = useActivity();
  return (
    <Segmented
      options={options}
      value={store.filters.value.outcome}
      label="Resultado"
      {...(isBlock ? { isBlock } : {})}
      onChange={(outcome) => void store.filter({ outcome })}
    />
  );
};
