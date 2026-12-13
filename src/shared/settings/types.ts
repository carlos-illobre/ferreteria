// What Configuración shows for the signed-in user (CU-02, RF-US-02, RF-US-06).
export interface LinkedPhone {
  // Shown as «Celular de <owner>».
  owner: string;
  lastSeen: string;
}

export interface Settings {
  account: { name: string; email: string; initials: string };
  fingerprint: { registeredOn: string } | null;
  phone: LinkedPhone | null;
}
