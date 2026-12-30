// RF-EM-01, ADR-0006: «Reportar un error o una mejora», with its form, is fetched only once asked, so it does not weigh on the first load.
import type { ComponentType, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { ReportDialogProps } from "./ReportDialog";

export const LazyReportDialog = (props: ReportDialogProps): JSX.Element | null => {
  const [View, setView] = useState<ComponentType<ReportDialogProps> | null>(null);
  useEffect(() => void import("./ReportDialog").then((m) => setView(() => m.ReportDialog)), []);
  return View ? <View {...props} /> : null;
};
