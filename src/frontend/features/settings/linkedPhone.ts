// RF-US-06 (ADR-0030 §3): the linked device as Configuración shows it, from the presence the server tells: on the
// computer, the user's phone with its channel open («Celular conectado»); on the phone, the user's computer. Either
// one is connected right now, and a computer has no name of its own.
import type { ServerEvents } from "@shared/events/types";
import type { LinkedPhone } from "@shared/settings/types";

export const linkedPhone = (
  owner: string,
  presence: ServerEvents["presence"],
  isPhone: boolean,
): LinkedPhone | null =>
  (isPhone ? presence.isComputerConnected : presence.isPhoneConnected)
    ? { owner, computer: "Tu computadora", lastSeen: "ahora" }
    : null;
