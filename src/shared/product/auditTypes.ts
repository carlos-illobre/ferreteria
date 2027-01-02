// Types of action of a product's own screen (RF-AU-05, RF-AU-20, ADR-0050 §1.1; CU-07, CU-08, RF-IN-06 to RF-IN-08,
// RF-PR-02): where it is and its minimum, units written off and the % chosen.
import type { AuditEntrySummary, AuditTypeDeclaration } from "@modules/audit/shared/types";
import { targetName } from "../catalog/targetName";

const group = "Productos";
const productOf = (entry: AuditEntrySummary): string => targetName(entry, "product", "un producto");

export const auditTypes: AuditTypeDeclaration[] = [
  {
    id: "product.placeSaved",
    text: (entry) => `Cambió la ubicación o el mínimo de ${productOf(entry)}`,
    group,
    icon: "map-pin",
    tone: "plain",
  },
  {
    id: "product.writtenOff",
    text: (entry) => `Dio de baja unidades de ${productOf(entry)}`,
    group,
    icon: "package-minus",
    tone: "destructive",
  },
  {
    id: "product.markupSaved",
    text: (entry) => `Eligió el % de ganancia de ${productOf(entry)}`,
    group,
    icon: "badge-percent",
    tone: "plain",
  },
  {
    id: "product.unitSaved",
    text: (entry) => `Cambió la unidad en que se vende ${productOf(entry)}`,
    group,
    icon: "ruler",
    tone: "plain",
  },
];
