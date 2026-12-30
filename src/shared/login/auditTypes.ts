// The types of action of the sign-in (RF-AU-09, RF-AU-10, ADR-0050 §1.1 and §4): coming in with Google, the
// fingerprint of the day or the computer's code, letting a computer in from the phone (which may come in too), registering the fingerprint,
// confirming who acts (the fingerprint on this phone, or on the phone for a computer, or cancelling it) and «Salir». An account nobody let in leaves none.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";

const group = "Ingreso";

const declare = (id: string, text: string, icon: string): AuditTypeDeclaration => ({
  id,
  text: () => text,
  group,
  icon,
  tone: "plain",
});

export const auditTypes: readonly AuditTypeDeclaration[] = [
  declare("login.signedInGoogle", "Entró con Google", "log-in"),
  declare("login.unlocked", "Entró con la huella", "lock-keyhole-open"),
  declare("login.computerApproved", "Dejó entrar una compu con la huella", "monitor-smartphone"),
  declare("login.phoneAndComputer", "Entró con la huella y dejó entrar una compu", "smartphone"),
  declare(
    "login.phoneConnected",
    "Entró en el celular con la huella, para conectarlo a una compu",
    "scan-line",
  ),
  declare("login.signedInQr", "Entró en la compu con el QR", "qr-code"),
  declare("login.signedOut", "Salió", "log-out"),
  declare("login.fingerprintSaved", "Registró la huella del celular", "fingerprint"),
  declare("login.confirmedFingerprint", "Confirmó con la huella que es quien hace el cambio", "shield-check"),
  declare("login.computerConfirmed", "Confirmó con la huella un cambio en una compu", "user-check"),
  declare("login.confirmCancelled", "Canceló la confirmación de un cambio", "shield-x"),
];
