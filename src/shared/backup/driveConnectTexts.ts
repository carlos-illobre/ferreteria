// What «Copias de seguridad» says when the browser comes back from Google after «Conectar Google Drive» (CU-20
// «conectar», RF-CF-08, ADR-0048 §3.2): never which account is the right one.
import type { DriveConnectResult } from "./types";

export const driveConnectTexts: Record<DriveConnectResult, string> = {
  connected: "Listo: Google Drive conectado.",
  otherAccount: "Esa cuenta de Google no es la del responsable. Entrá con la cuenta del responsable.",
  notConnected: "No se conectó Google Drive.",
};
