// What «Copias de seguridad» says when the browser comes back from Google after «Conectar Google Drive» (CU-20
// «conectar», RF-CF-08, ADR-0048 §3.2): never which account is the right one.
import type { DriveConnectResult } from "./types";

export const driveConnectTexts: Record<DriveConnectResult, string> = {
  connected: "Listo: Google Drive conectado.",
  otherAccount:
    "Esa cuenta de Google no puede guardar las copias: tiene que ser la de un SuperAdministrador de Ferrebress.",
  sameAccount:
    "Esa cuenta de Google ya está conectada. Si dejó de andar, desconectala y volvé a conectarla; para tener las copias en otro lugar, entrá con otra cuenta.",
  noPlace: "No se conectó: el lugar que queda es solo para la cuenta que se eligió al instalar Ferrebress.",
  notConnected: "No se conectó Google Drive.",
};
