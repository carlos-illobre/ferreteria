// CU-22 RF-PN-11: what bringing a file changed, as the screen says it.
import type { BpmnNotice } from "@modules/bpmn/shared/types";

export const fileNoticeText = (notice: BpmnNotice): string => {
  if (notice.code === "foreign_data_removed") return "Se quitaron datos de otro programa que acá no se usan.";
  return notice.count === 1
    ? "Se trajo 1 tarea de otro tipo como tarea común."
    : `Se trajeron ${notice.count} tareas de otro tipo como tareas comunes.`;
};
