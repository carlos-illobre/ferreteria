// CU-02 mocks: Configuración with a linked phone.
import type { LinkedPhone, Settings } from "@shared/settings/types";

export const settingsWithPhone: Settings & { phone: LinkedPhone } = {
  account: { name: "Usuario de prueba", email: "usuario1@ejemplo.com", initials: "UP" },
  fingerprint: { registeredOn: "02/12" },
  phone: { owner: "Usuario de prueba", computer: "Mostrador", lastSeen: "hace 1 min" },
};
