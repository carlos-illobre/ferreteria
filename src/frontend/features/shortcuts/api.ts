// CU-24 RF-TE-26 (ADR-0058 §5): the keys the person changed, against the backend; mocks/api.ts has the same exports.
import { http } from "@lib/http/http";
import type { Shortcuts } from "@shared/settings/types";

export const getShortcuts = (): Promise<Shortcuts> => http.get("/api/settings/shortcuts");

// The whole list each time.
export const saveShortcuts = (shortcuts: Shortcuts): Promise<Shortcuts> =>
  http.post("/api/settings/shortcuts", shortcuts);
