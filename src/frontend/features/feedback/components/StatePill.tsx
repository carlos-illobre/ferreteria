// CU-17 RF-EM-03
import type { JSX } from "preact";
import { Pill } from "@lib/ui/index";
import type { Report } from "@shared/feedback/types";
import { reportLooks } from "../reportLooks";

// A pending report shows its kind; a closed one, how it was closed (feedback.html pill).
export const StatePill = ({
  report,
  class: className,
}: {
  report: Report;
  class?: string | undefined;
}): JSX.Element => {
  if (report.state === "done")
    return (
      <Pill tone="success" icon="circle-check" class={className}>
        Hecho
      </Pill>
    );
  if (report.state === "gone")
    return (
      <Pill tone="outline" icon="circle-x" class={className}>
        Descartado
      </Pill>
    );
  const look = reportLooks[report.kind];
  return (
    <Pill tone={look.pill} class={className}>
      {look.label}
    </Pill>
  );
};
