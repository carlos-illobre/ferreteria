// The types of action of what arrives from a device (RF-AU-05, RF-SC-19, ADR-0060 §5). What it records is its own kind's
// («Cobró sin internet…»); the sending alone, a «Deshacer» or something that had already arrived is nobody's action.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";

const group = "Sin internet";

export const auditTypes: readonly AuditTypeDeclaration[] = [
  {
    id: "offline.sent",
    text: () => "Mandó lo que guardó el dispositivo",
    group,
    icon: "laptop",
    tone: "plain",
    isNeverRecorded: true,
  },
  {
    id: "offline.kept",
    text: () => "Dejó para revisar una venta hecha sin internet",
    group,
    icon: "circle-help",
    tone: "plain",
  },
  // RF-SC-25, RF-SC-36: what never goes in, taken out of the device.
  {
    id: "offline.discarded",
    text: ({ counts }) =>
      counts["closedAccount"]
        ? "Sacó de la compu ventas guardadas de una cuenta quitada"
        : "Sacó de la compu ventas guardadas que no se podían leer",
    group,
    icon: "circle-alert",
    tone: "plain",
  },
];
