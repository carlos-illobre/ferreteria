// The linked device in Configuración (RF-US-06, ADR-0030 §3): what the computer and the phone show from the presence
// the server tells.
import { describe, expect, it } from "vitest";
import { linkedPhone } from "./linkedPhone";

const connected = { owner: "Ana Perez", computer: "Tu computadora", lastSeen: "ahora" };

describe("the linked phone", () => {
  it.each([
    {
      on: "the computer, with the phone connected",
      isPhone: false,
      phone: true,
      computer: true,
      shown: connected,
    },
    { on: "the computer, without it", isPhone: false, phone: false, computer: true, shown: null },
    {
      on: "the phone, with the computer connected",
      isPhone: true,
      phone: true,
      computer: true,
      shown: connected,
    },
    { on: "the phone, without it", isPhone: true, phone: true, computer: false, shown: null },
  ])("RF-US-06: $on", ({ isPhone, phone, computer, shown }) => {
    const presence = { isPhoneConnected: phone, isComputerConnected: computer };
    expect(linkedPhone("Ana Perez", presence, isPhone)).toEqual(shown);
  });
});
