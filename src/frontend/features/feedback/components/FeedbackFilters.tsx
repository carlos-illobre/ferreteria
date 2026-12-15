// CU-17 RF-EM-03
import type { JSX } from "preact";
import { Chip, Segmented } from "@lib/ui/index";
import type { ReportState } from "@shared/feedback/types";
import type { KindFilter } from "../createFeedback";
import { useFeedback } from "../useFeedback";
import styles from "./FeedbackDesktop.module.css";

const states: [ReportState, string][] = [
  ["open", "Pendientes"],
  ["done", "Hechos"],
  ["gone", "Descartados"],
];

const kinds: { value: KindFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "error", label: "Errores" },
  { value: "idea", label: "Mejoras" },
];

// One chip per state, each with how many reports it has.
export const StateChips = (): JSX.Element => {
  const store = useFeedback();
  const countOf = (state: ReportState): number =>
    store.items.value.filter((report) => report.state === state).length;
  return (
    <div class={styles.chips}>
      {states.map(([state, label]) => (
        <Chip
          key={state}
          isSelected={store.state.value === state}
          count={countOf(state)}
          onClick={() => store.pickState(state)}
        >
          {label}
        </Chip>
      ))}
    </div>
  );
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
