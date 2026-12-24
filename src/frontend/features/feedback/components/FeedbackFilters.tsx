// CU-17 RF-EM-03
import type { JSX } from "preact";
import { ChipGroup, Segmented } from "@modules/ui-kit/client/ui/index";
import type { ReportState } from "@shared/feedback/types";
import type { ReportKindFilter } from "../createFeedback";
import { useFeedback } from "../useFeedback";

const states: [ReportState, string][] = [
  ["open", "Pendientes"],
  ["done", "Hechos"],
  ["gone", "Descartados"],
];

const kinds: { value: ReportKindFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "error", label: "Errores" },
  { value: "idea", label: "Mejoras" },
];

// One chip per state, each with how many reports it has.
export const StateChips = (): JSX.Element => {
  const store = useFeedback();
  const options = states.map(([state, label]) => ({
    value: state,
    label,
    count: store.items.value.filter((report) => report.state === state).length,
  }));
  return <ChipGroup options={options} value={store.state.value} label="Estado" onChange={store.pickState} />;
};

export const KindSegmented = ({
  isBlock,
  class: className,
}: {
  isBlock?: boolean;
  class?: string | undefined;
}): JSX.Element => {
  const store = useFeedback();
  return (
    <Segmented
      options={kinds}
      value={store.kind.value}
      label="Tipo"
      {...(isBlock ? { isBlock } : {})}
      class={className}
      onChange={store.pickKind}
    />
  );
};
