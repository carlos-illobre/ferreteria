// Types of action of Planillas (RF-AU-05, RF-AU-20, ADR-0050 §1.1; CU-04, RF-LP-02, RF-LP-06, RF-LP-07): how an
// import ended: imported (one entry with the counts, never one per price), or kept with something to answer; each answer, with what was asked and said; and what was decided. Sending the file before it writes nothing: no entry. The supplier's name is personal data
// (RF-AU-14): the phrase never says it.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";
import { targetName } from "../audit/targetName";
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
    id: "lists.leftWaiting",
    text: () => "Subió una planilla que tiene algo para contestar",
    group,
    icon: "clock-alert",
    tone: "plain",
  },
  {
    id: "lists.leftPending",
    text: () => "Subió una planilla que quedó sin importar",
    group,
    icon: "hourglass",
    tone: "plain",
  },
  {
    id: "lists.answered",
    text: (entry) =>
      `Contestó una pregunta de una planilla: ${targetName(entry, "listQuestion", "una pregunta")}`,
    group,
    icon: "file-question",
    tone: "plain",
  },
  {
    id: "lists.notKnown",
    text: () => "Dijo «No sé» a una pregunta de una planilla",
    group,
    icon: "inbox",
    tone: "plain",
  },
  {
    id: "lists.answerUndone",
    text: (entry) =>
      `Deshizo su última respuesta sobre una planilla: ${targetName(entry, "listQuestion", "una respuesta")}`,
    group,
    icon: "arrow-left",
    tone: "plain",
  },
  {
    id: "lists.decided",
    text: (entry) => `Decidió qué hacer con una planilla: ${targetName(entry, "listQuestion", "seguir")}`,
    group,
    icon: "file-spreadsheet",
    tone: "plain",
  },
  {
    id: "lists.recipeRedone",
    text: () => "Pidió aprender de nuevo a leer la lista de un proveedor",
    group,
    icon: "rows-3",
    tone: "plain",
  },
  {
    id: "lists.vatChanged",
    text: () => "Corrigió si los precios de una lista incluyen IVA",
    group,
    icon: "equal-not",
    tone: "plain",
  },
  {
    id: "lists.priceDoubted",
    text: (entry) => `Avisó que el precio de ${targetName(entry, "product", "un producto")} está mal`,
    group,
    icon: "info",
    tone: "plain",
  },
  {
    id: "lists.priceSettled",
    text: (entry) => `Resolvió el precio en duda de ${targetName(entry, "product", "un producto")}`,
    group,
    icon: "tags",
    tone: "plain",
  },
  {
    id: "lists.notImported",
    text: () => "Sacó una planilla sin importarla",
    group,
    icon: "search-x",
    tone: "plain",
  },
];
