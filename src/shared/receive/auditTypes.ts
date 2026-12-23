// Types of action of Recepción (RF-AU-05, RF-AU-20, ADR-0050 §1.1; CU-13, RF-CO-02, RF-AN-03): the goods received,
// saying how many lines and whether what was read was corrected. Reading the photo, or passing it from the phone,
// writes nothing: no entry. The supplier's name is personal data (RF-AU-14): the phrase never says it.
import type { AuditEntrySummary, AuditTypeDeclaration } from "@modules/audit/shared/types";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";

const group = "Recepción";

const receivedText = ({ counts }: AuditEntrySummary): string => {
  const lines = counts["lines"] ?? 0;
  const received = `Recibió mercadería: ${formatThousands(lines)} ${lines === 1 ? "renglón" : "renglones"}`;
  return counts["corrected"] ? `${received}, corrigiendo lo leído de la foto` : received;
};

export const auditTypes: AuditTypeDeclaration[] = [
  {
    id: "receive.saved",
    text: receivedText,
    group,
    icon: "package-check",
    tone: "plain",
  },
];
