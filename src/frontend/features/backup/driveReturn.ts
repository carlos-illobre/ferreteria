// ADR-0048 §3, CU-20 «conectar Google Drive»: back from Google, the server sends the browser to /backups with
// ?drive=<result>. The screen says it once; the result leaves the address, so «Actualizar» does not repeat it.
import type { BackupConnection, DriveConnectResult } from "@shared/backup/types";

const results: readonly DriveConnectResult[] = [
  "connected",
  "otherAccount",
  "sameAccount",
  "noPlace",
  "notConnected",
];

export const readDriveReturn = (): DriveConnectResult | null => {
  const url = new URL(location.href);
  const result = results.find((one) => one === url.searchParams.get("drive")) ?? null;
  if (result === null) return null;
  url.searchParams.delete("drive");
  history.replaceState(history.state, "", url);
  return result;
};

// S7 UI-7 RF-CF-23: what the address says is only shown when the state agrees: «conectado» only once Drive is
// connected, and nothing where there are no copies to connect (an address put together by hand says nothing).
export const shownDriveReturn = (
  result: DriveConnectResult | null,
  connection: BackupConnection,
): DriveConnectResult | null => {
  if (connection === "noCopies" || connection === "unconfigured") return null;
  return result === "connected" && connection !== "connected" ? null : result;
};
