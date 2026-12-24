// CU-09
// RF-PR-10: a manual price far from the suggested one is noted in Anomalías.
import type { JSX } from "preact";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { Pill } from "@modules/ui-kit/client/ui/index";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";

export interface DeviationPillProps {
  line: SaleLine;
  // After the stock, on the same line: « · » separates them.
  hasDot?: boolean;
  class?: string | undefined;
}

export const DeviationPill = ({ line, hasDot, class: className }: DeviationPillProps): JSX.Element | null => {
  const deviation = useSell().deviationOf(line);
  if (!deviation) return null;
  return (
    <>
      {hasDot && " · "}
      <Pill tone="urgent" icon="triangle-alert" class={className}>
        {`${deviation > 0 ? "+" : "−"}${formatPercent(Math.abs(deviation))} del sugerido: va a Anomalías`}
      </Pill>
    </>
  );
};
