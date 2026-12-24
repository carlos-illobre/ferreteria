// CU-17
// An error in red with its bug, an improvement in yellow with its bulb.
import type { IconName } from "@modules/ui-kit/client/ui/index";
import type { ReportKind } from "@shared/feedback/types";

export interface ReportLook {
  label: string;
  // The head of an open report: «Un error», «Una mejora».
  title: string;
  icon: IconName;
  tile: "danger" | "urgent";
  pill: "error" | "urgent";
}

export const reportLooks: Record<ReportKind, ReportLook> = {
  error: { label: "Error", title: "Un error", icon: "bug", tile: "danger", pill: "error" },
  idea: { label: "Mejora", title: "Una mejora", icon: "lightbulb", tile: "urgent", pill: "urgent" },
};
