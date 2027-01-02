// Types of action of Planillas (RF-AU-05, RF-AU-20, ADR-0050 §1.1; CU-04, RF-LP-02, RF-LP-06, RF-LP-07): how an
// import ended: imported (one entry with the counts, never one per price), waiting for the VAT answer, or kept
// without importing. Sending the file before it writes nothing: no entry. The supplier's name is personal data
// (RF-AU-14): the phrase never says it.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";

const group = "Planillas";

const many = (count: number, one: string, more: string): string =>
  `${formatThousands(count)} ${count === 1 ? one : more}`;

const importedText = (counts: Record<string, number>): string =>
  `${many(counts["prices"] ?? 0, "precio cambiado", "precios cambiados")} y ${many(counts["newProducts"] ?? 0, "producto nuevo", "productos nuevos")}`;

export const auditTypes: AuditTypeDeclaration[] = [
  {
    id: "lists.imported",
    text: ({ counts }) => `Importó la lista de un proveedor: ${importedText(counts)}`,
    group,
    icon: "file-check",
    tone: "plain",
  },
  {
    id: "lists.importedSure",
    text: ({ counts }) => `Importó igual una lista con avisos: ${importedText(counts)}`,
    group,
    icon: "file-spreadsheet",
    tone: "plain",
  },
  {
    id: "lists.leftWaiting",
    text: () => "Empezó a importar una lista; falta confirmarla porque tiene avisos",
    group,
    icon: "clock-alert",
    tone: "plain",
  },
  {
    id: "lists.notImported",
    text: () => "No importó una lista que tenía avisos",
    group,
    icon: "search-x",
    tone: "plain",
  },
  {
    id: "lists.vatAsked",
    text: () => "Empezó a importar una lista; falta decir si los precios incluyen IVA",
    group,
    icon: "file-question",
    tone: "plain",
  },
  {
    id: "lists.leftPending",
    text: () => "Subió una planilla que quedó sin importar",
    group,
    icon: "hourglass",
    tone: "plain",
  },
];
