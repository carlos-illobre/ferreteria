// CU-02 RF-CF-01: Configuración against the backend (ADR-0028); mocks/api.ts has the same exports.
import { http } from "@lib/http/http";
import type { Account } from "@shared/login/types";
import type { Preferences, Settings } from "@shared/settings/types";
import * as mocks from "./mocks/api";

// CU-01: the account and the fingerprint come from Ingreso; the linked phone, with the computer's QR (V2): until
// then, invented.
export const getSettings = async (): Promise<Settings> => {
  const [account, invented] = await Promise.all([
    http.get<Account>("/api/login/account"),
    mocks.getSettings(),
  ]);
  return { ...account, phone: invented.phone };
};

// «Salir»: the session ends on the server too (CU-01).
export const deleteSession = async (): Promise<void> => {
  await http.post("/api/login/signOut", {});
};

// ADR-0031 §7: the signed-in user's preferences; null while they never chose any.
export const getPreferences = (): Promise<Preferences | null> => http.get("/api/settings/preferences");

// RF-CF-01: saved for the user, the same on every device.
export const savePreferences = (preferences: Preferences): Promise<Preferences> =>
  http.post("/api/settings/preferences", preferences);
