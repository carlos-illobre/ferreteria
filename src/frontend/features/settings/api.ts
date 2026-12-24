// CU-02 RF-CF-01: Configuración against the backend (ADR-0028); mocks/api.ts has the same exports.
import { http } from "@lib/http/http";
import { listenServerEvent } from "@lib/events/listenServerEvent";
import type { ServerEvents } from "@shared/events/types";
import type { LinkedPhone, Preferences, Settings } from "@shared/settings/types";
import { linkedPhone } from "./linkedPhone";

// CU-01: the account and the fingerprint come from Ingreso.
export const getSettings = (): Promise<Settings> => http.get("/api/login/account");

// RF-US-06 (ADR-0030 §3): the linked device, each time the server tells the user's presence, and the one it told
// before the screen opened (a state); returns how to stop.
export const listenLinkedPhone = (
  owner: string,
  isPhone: boolean,
  onPhone: (phone: LinkedPhone | null) => void,
): (() => void) =>
  listenServerEvent<ServerEvents["presence"]>(
    "presence",
    (presence) => onPhone(linkedPhone(owner, presence, isPhone)),
    { isState: true },
  );

// «Salir»: the session ends on the server too (CU-01).
export const deleteSession = async (): Promise<void> => {
  await http.post("/api/login/signOut", {});
};

// ADR-0031 §7: the signed-in user's preferences; null while they never chose any.
export const getPreferences = (): Promise<Preferences | null> => http.get("/api/settings/preferences");

// RF-CF-01: saved for the user, the same on every device.
export const savePreferences = (preferences: Preferences): Promise<Preferences> =>
  http.post("/api/settings/preferences", preferences);
