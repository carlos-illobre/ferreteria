// The types of action of Anomalías (RF-AU-05, ADR-0050 §1.1, CU-03 RF-AN-02): an anomaly marked reviewed, each way
// of one tap that also does what it says, and the new parser asked for a sheet no parser reads. A screen's
// error report is declared because every route is, but never recorded: nobody did it (RF-AU-02).
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";

const group = "Anomalías";

const declare = (id: string, text: string, icon: string): AuditTypeDeclaration => ({
  id,
  text: () => text,
  group,
  icon,
  tone: "plain",
});

export const auditTypes: readonly AuditTypeDeclaration[] = [
  declare("anomalies.reviewed", "Marcó revisada una anomalía", "circle-check"),
  declare("anomalies.invoicePriceKept", "Usó el precio de la factura", "receipt-text"),
  declare("anomalies.recountAsked", "Pidió volver a contar un producto", "rotate-ccw"),
  declare("anomalies.provisionalLinked", "Vinculó un producto provisorio", "link"),
  declare("anomalies.saleRecorded", "Registró una venta hecha sin internet que estaba para revisar", "eye"),
  declare("anomalies.saleLeftOut", "Dejó sin registrar una venta hecha sin internet", "minus"),
  { ...declare("anomalies.sheetDiscarded", "Descartó una planilla", "archive"), tone: "destructive" },
  { ...declare("anomalies.screenError", "La pantalla mandó un error", "bug"), isNeverRecorded: true },
  declare("anomalies.parserAsked", "Pidió el lector nuevo de una planilla", "bot"),
];
