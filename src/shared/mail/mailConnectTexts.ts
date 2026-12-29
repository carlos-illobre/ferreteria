// What Claves de servicios says when the browser comes back from Google after «Conectar» the business Gmail (CU-28, RF-CR-01, ADR-0062 §2).
import type { MailConnectResult } from "./types";

export const mailConnectTexts: Record<MailConnectResult, string> = {
  connected: "Listo: Gmail del negocio conectado.",
  sharedAccount:
    "Esa cuenta también entra a Ferrebress. Elegí el Gmail del negocio, que es solo para mandar.",
  noSending: "Faltó aceptar «Enviar correos en tu nombre». Conectalo otra vez y marcá ese permiso.",
  notConnected: "No se conectó el Gmail del negocio.",
};
