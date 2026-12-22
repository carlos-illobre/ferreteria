// ADR-0048 §3, CU-20 «conectar Google Drive»: back from Google, the server sends the browser to Administración with
// ?drive=<result>. The screen says it once; the result leaves the address, so «Actualizar» does not repeat it.
import type { DriveConnectResult } from "@shared/backup/types";

const results: readonly DriveConnectResult[] = ["connected", "otherAccount", "notConnected"];

export const readDriveReturn = (): DriveConnectResult | null => {
  const url = new URL(location.href);
  const result = results.find((one) => one === url.searchParams.get("drive")) ?? null;
  if (result === null) return null;
  url.searchParams.delete("drive");
  history.replaceState(history.state, "", url);
  return result;
};
