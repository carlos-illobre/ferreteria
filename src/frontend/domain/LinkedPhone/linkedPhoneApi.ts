// RF-US-06 (ADR-0030 §2 §3): what one user's devices tell each other through the server: whether the phone is
// connected, the computer's ask for a scan and the code the phone read. Mocks mode puts mocks/linkedPhoneApi.ts in
// its place.
import { listenServerEvent } from "@lib/events/listenServerEvent";
import { http } from "@lib/http/http";
import type { ServerEvents } from "@shared/events/types";
import type { Account } from "@shared/login/types";

// A state: listening after the channel opened still gets what the server said then.
export const listenPresence = (listener: (presence: ServerEvents["presence"]) => void): (() => void) =>
  listenServerEvent("presence", listener, { isState: true });

// The phone is the signed-in user's own: «Celular de <name>».
export const getOwner = async (): Promise<string> =>
  (await http.get<Account>("/api/login/account")).account.name;

// On the computer: the phone's camera opens for it, or closes.
export const askPhoneScan = async (isOpen: boolean): Promise<void> => {
  await http.post("/api/catalog/phoneScan", { isOpen });
};

export const listenScan = (listener: (code: string) => void): (() => void) =>
  listenServerEvent<ServerEvents["scan"]>("scan", ({ code }) => listener(code));

// On the phone: the computer's ask, and the code read for it.
export const listenPhoneScan = (listener: (isOpen: boolean) => void): (() => void) =>
  listenServerEvent<ServerEvents["phoneScan"]>("phoneScan", ({ isOpen }) => listener(isOpen));

export const sendScan = async (code: string, key: string): Promise<void> => {
  await http.post("/api/catalog/scan", { code }, key);
};
