import type { IconName } from "@lib/ui/index";
import type { ReportKind } from "@shared/feedback/types";

export interface ReportLook {
  label: string;
  // The head of an open report: «Un error», «Una mejora».
  title: string;
  icon: IconName;
  tile: "danger" | "urgent";
  pill: "error" | "urgent";
}

// feedback.html KIND: an error in red with its bug, an improvement in yellow with its bulb.
export const reportLooks: Record<ReportKind, ReportLook> = {
  error: { label: "Error", title: "Un error", icon: "bug", tile: "danger", pill: "error" },
  idea: { label: "Mejora", title: "Una mejora", icon: "lightbulb", tile: "urgent", pill: "urgent" },
};
