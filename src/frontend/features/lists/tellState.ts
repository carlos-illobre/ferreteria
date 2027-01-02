// CU-04 alternative flows, RF-LP-02, RF-LP-04, RF-US-22: a file no parser could take says why, with «Ver» to open
// it in Anomalías for whoever may see them.
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { canDo } from "@domain/Access/canDo";
import { anomalySeerOf } from "@shared/anomalies/anomalyCatalog";
import type { ParserRequest, SupplierList } from "@shared/lists/types";
import { listStageOf, type ListStage } from "./listStage";

// A file no parser knows, or one two parsers recognise, stays in Anomalías (CU-04 alternative flows,
// RF-LP-02, RF-LP-04).
const stateNotes: Partial<Record<ListStage, (list: SupplierList) => string>> = {
  rejected: () => "Quedó en Anomalías: dos lectores la reconocen",
  asking: () => "Tiene una pregunta para contestar",
  processing: () => "La estamos procesando",
  importing: () => "Se importa sola en unos segundos: todavía no cambió ningún precio",
  unasked: () => "Avisado en Anomalías: desde ahí se pide el lector nuevo",
  waiting: (list) =>
    `Lector pedido el ${(list.parserRequest as ParserRequest).on}: cuando esté, la planilla se importa sola`,
  notRecognized: () => "El lector nuevo no la reconoce: sigue en Anomalías",
};

// One on its way is told in Planillas itself: it has no anomaly.
const onItsWay: ListStage[] = ["asking", "processing", "importing"];
const canSee = (stage: ListStage): boolean =>
  !onItsWay.includes(stage) &&
  canDo(anomalySeerOf(stage === "rejected" ? "sheetTwoParsers" : "sheetWithoutParser"));

export const tellState = (list: SupplierList, openAnomalies: () => void): void => {
  const stage = listStageOf(list);
  const text = stateNotes[stage]?.(list);
  if (!text) return;
  const see = canSee(stage) && { action: { label: "Ver", onClick: openAnomalies } };
  showToast({ text, icon: "triangle-alert", ...see });
};
