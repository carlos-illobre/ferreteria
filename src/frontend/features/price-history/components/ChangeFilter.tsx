// CU-04 RF-LP-07
import type { JSX } from "preact";
import { formatThousands } from "@lib/format/formatThousands";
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

// lib/ui Segmented with the count of each option after its name (price-history.html filterHtml); the
// count is a shared change reported for lib/ui.
export const ChangeFilter = ({ isPhone = false }: { isPhone?: boolean }): JSX.Element | null => {
  const history = useHistory();
  const open = history.open.value;
  if (!open) return null;
  return (
    <div
      class={`${styles.segmented} ${isPhone ? styles.grid : ""}`}
      role="radiogroup"
      aria-label="Qué cambió"
    >
      {kinds.map(([kind, label]) => (
        <button
          key={kind}
          type="button"
          role="radio"
          aria-checked={kind === history.kind.value}
          onClick={() => history.pickKind(kind)}
        >
          {label}
          <span class={styles.n}>{formatThousands(countOf(open, kind))}</span>
        </button>
      ))}
    </div>
  );
};
