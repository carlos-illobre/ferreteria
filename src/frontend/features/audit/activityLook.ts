// P-21 RF-AU-05 RF-AU-19: how an entry shows, from its type in the catalogue: the phrase built from the entry, its
// group, its icon and its tone. What deletes, voids or takes away is red; what was not done, amber, whatever its type.
import { iconPaths } from "@modules/ui-kit/client/ui/Icon/iconPaths";
import type { IconName } from "@modules/ui-kit/client/ui/Icon/Icon";
import type { AuditEntrySummary, AuditTypeDeclaration } from "@modules/audit/shared/types";
import { auditTypeCatalog } from "@shared/audit/auditTypeCatalog";

// RF-AU-19: the types the filters offer: not the ones never recorded, which would always come out empty.
export const recordedTypes: readonly AuditTypeDeclaration[] = [...auditTypeCatalog.values()].filter(
  ({ isNeverRecorded }) => !isNeverRecorded,
);

export interface ActivityLook {
  text: string;
  group: string;
  icon: IconName;
  tile: "brand" | "danger" | "urgent";
}

const isIcon = (name: string): name is IconName => name in iconPaths;

// A type the screen does not know yet (a newer server): said plainly.
const unknownType = { text: (): string => "Hizo una acción", group: "", icon: "", tone: "plain" };

const tileOf = (entry: AuditEntrySummary, tone: string): ActivityLook["tile"] => {
  if (entry.outcome === "rejected") return "urgent";
  return tone === "destructive" ? "danger" : "brand";
};

export const activityLook = (entry: AuditEntrySummary): ActivityLook => {
  const type = auditTypeCatalog.get(entry.type) ?? unknownType;
  return {
    text: type.text(entry),
    group: type.group,
    icon: isIcon(type.icon) ? type.icon : "circle-dot",
    tile: tileOf(entry, type.tone),
  };
};
