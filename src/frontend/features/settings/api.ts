// CU-02 RF-CF-01: Configuración against the backend (ADR-0028); mocks/api.ts has the same exports.
import { http } from "@lib/http/http";
import type { Preferences } from "@shared/settings/types";

// The account, the fingerprint and the linked phone come with the sign-in (CU-01): until then, invented.
export { getSettings } from "./mocks/api";

// ADR-0031 §7: the signed-in user's preferences; null while they never chose any.
export const getPreferences = (): Promise<Preferences | null> => http.get("/api/settings/preferences");

// RF-CF-01: saved for the user, the same on every device.
export const savePreferences = (preferences: Preferences): Promise<Preferences> =>
  http.post("/api/settings/preferences", preferences);
