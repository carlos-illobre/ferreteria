// CU-03 RF-AN-01 RF-AN-04
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Chip, Menu } from "@modules/ui-kit/client/ui/index";
import type { AnomalyKind } from "@shared/anomalies/types";
import { anomalyKinds } from "../anomalyKinds";

interface MoreKindsProps {
  kinds: { kind: AnomalyKind; count: number }[];
  onPick: (kind: AnomalyKind) => void;
}

// «Más», with how many are open among the kinds without a chip: it opens their list (a sheet on the phone); the
// chosen one gets its chip.
export const MoreKinds = ({ kinds, onPick }: MoreKindsProps): JSX.Element => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const items = kinds.map(({ kind, count }) => ({
    icon: anomalyKinds[kind].icon,
    label: anomalyKinds[kind].label,
    count,
    onClick: () => onPick(kind),
  }));
  return (
    <>
      <Chip
        hasPopup
        count={kinds.reduce((sum, { count }) => sum + count, 0)}
        onClick={(event) => setAnchor(anchor ? null : (event.currentTarget as HTMLElement))}
      >
        Más
      </Chip>
      {anchor && <Menu anchor={anchor} items={items} title="Más tipos" onClose={() => setAnchor(null)} />}
    </>
  );
};
