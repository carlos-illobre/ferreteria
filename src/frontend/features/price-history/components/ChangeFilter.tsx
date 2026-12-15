// CU-04 RF-LP-07
import type { JSX } from "preact";
import { Segmented } from "@lib/ui/index";
import type { PriceChangeKind } from "@shared/lists/priceChangeKind";
import type { PriceImport } from "@shared/lists/types";
import { useHistory } from "../useHistory";
import styles from "./ChangeFilter.module.css";

const kinds: [PriceChangeKind, string][] = [
  ["up", "Subieron"],
  ["down", "Bajaron"],
  ["new", "Nuevos"],
  ["gone", "Ya no están"],
];

const countOf = (open: PriceImport, kind: PriceChangeKind): number =>
  ({ up: open.upCount, down: open.downCount, new: open.newCount, gone: open.goneCount })[kind];

// What changed, each option with how many (price-history.html filterHtml); 2 by 2 on the phone.
export const ChangeFilter = ({ isPhone = false }: { isPhone?: boolean }): JSX.Element | null => {
  const history = useHistory();
  const open = history.open.value;
  if (!open) return null;
  return (
    <Segmented
      label="Qué cambió"
      class={`${styles.filter} ${isPhone ? styles.grid : ""}`}
      options={kinds.map(([value, label]) => ({ value, label, count: countOf(open, value) }))}
      value={history.kind.value}
      onChange={history.pickKind}
    />
  );
};
