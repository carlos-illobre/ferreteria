// The types of action of Recibos de sueldo (RF-RS-48, ADR-0050 §1.1): who loaded or changed what, never an amount, a CUIL, a mail nor a
// name: the employee goes by their number, as a customer does (RF-AU-14).
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";
import { targetName } from "../audit/targetName";

const declare = (what: string, words: string, icon: string): AuditTypeDeclaration => ({
  ...{ id: `payslips.${what}`, text: () => words, group: "Recibos de sueldo", icon, tone: "plain" },
});

type Tone = AuditTypeDeclaration["tone"];
// «Aprobó un recibo de diciembre de 2026»: of whom, only by their number.
const onReceipt = (
  what: string,
  verb: string,
  look: { icon: string; tone?: Tone },
): AuditTypeDeclaration => ({
  ...{ id: `payslips.${what}`, group: "Recibos de sueldo", tone: "plain", ...look },
  text: (entry) => `${verb} de ${targetName(entry, "payslipMonth", "sueldo")}`,
});
// «Emitió el recibo N.º 12 de diciembre de 2026».
const onIssued = (what: string, verb: string, look: { icon: string; tone?: Tone }): AuditTypeDeclaration => ({
  ...{ id: `payslips.${what}`, group: "Recibos de sueldo", tone: "plain", ...look },
  text: (entry) => {
    const number = targetName(entry, "payslipNumber", "");
    const month = targetName(entry, "payslipMonth", "sueldo");
    return number ? `${verb} el recibo ${number} de ${month}` : `${verb} un recibo de ${month}`;
  },
});

export const auditTypes: readonly AuditTypeDeclaration[] = [
  declare("businessSaved", "Cambió los datos de un comercio", "store"),
  declare("employeeSaved", "Cambió los datos de un empleado", "users"),
  declare("emailChanged", "Cambió el correo de un empleado", "mail"),
  // RF-RS-67.
  declare("phoneLinked", "Vinculó el celular de un empleado", "smartphone-nfc"),
  declare("phoneUnlinked", "Desvinculó el celular de un empleado", "unlink"),
  declare("logoSaved", "Cambió el logo de un comercio", "image-plus"),
  declare("settingSaved", "Completó un dato de sueldos", "calculator"),
  declare("scaleSaved", "Confirmó la escala de sueldos", "layers"),
  {
    ...declare("employeeDeleted", "Borró un empleado sin recibos", "user-round-x"),
    tone: "destructive",
  },
  onReceipt("receiptsMade", "Hizo los recibos", { icon: "files" }),
  onReceipt("receiptPrepared", "Preparó un recibo", { icon: "file-pen" }),
  onReceipt("amountsSaved", "Completó un importe de un recibo", { icon: "file-input" }),
  onReceipt("lineCorrected", "Corrigió un recibo", { icon: "file-pen-line" }),
  onReceipt("receiptApproved", "Aprobó un recibo", { icon: "file-check-2" }),
  onReceipt("draftDeleted", "Borró un borrador de recibo", { icon: "file-minus", tone: "destructive" }),
  onIssued("receiptIssued", "Emitió", { icon: "stamp" }),
  onIssued("receiptSigned", "Marcó firmado", { icon: "signature" }),
  onIssued("signatureRemoved", "Sacó la marca de firmado:", { icon: "file-clock" }),
  onIssued("receiptMailed", "Mandó por correo", { icon: "paperclip" }),
  onIssued("receiptVoided", "Anuló", { icon: "file-x", tone: "destructive" }),
];
