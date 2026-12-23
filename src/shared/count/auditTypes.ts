// Types of action of Inventario (RF-AU-05, RF-AU-20, ADR-0050 §1.1; CU-11, RF-IN-04): a product counted.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";
import { targetName } from "../catalog/targetName";

export const auditTypes: AuditTypeDeclaration[] = [
  {
    id: "count.saved",
    text: (entry) => `Contó ${targetName(entry, "product", "un producto")}`,
    group: "Inventario",
    icon: "package-search",
    tone: "plain",
  },
];
