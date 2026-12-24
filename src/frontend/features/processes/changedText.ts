// CU-22 RF-PN-01: who changed a diagram last and when, as the list and the diagram say it: «Cambiado por Usuario de prueba B,
// ayer 17:25», «Cambiado por Usuario de prueba C el 09/12, 18:05».
import type { DiagramRow } from "@shared/processes/types";

export const changedText = ({
  updatedBy,
  updatedWhen,
}: Pick<DiagramRow, "updatedBy" | "updatedWhen">): string => {
  if (/^\d/.test(updatedWhen)) return `Cambiado por ${updatedBy} el ${updatedWhen}`;
  const [day = "", time = ""] = updatedWhen.split(", ");
  return `Cambiado por ${updatedBy}, ${day.toLowerCase()} ${time}`.trim();
};
