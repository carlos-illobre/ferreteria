// Why a mail did not go out, in words (RF-CR-08, ADR-0062 §3): after «No salió:», and in Actividad.
import type { MailFailure } from "@modules/mailer/shared/types";

export const mailFailureTexts: Record<MailFailure, string> = {
  cut: "Google cortó el permiso y hay que conectar el Gmail de nuevo",
  client: "Google no aceptó las claves del proyecto",
  apiOff: "falta habilitar «Gmail API» en el proyecto de Google",
  limit: "el Gmail llegó a su límite de envíos; probá mañana",
  refused: "Google no lo aceptó",
  unreachable: "no pudimos hablar con Google; probá de nuevo en un rato",
};
