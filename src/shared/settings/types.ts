// What Configuración shows for the signed-in user (CU-02, RF-CF-01, RF-US-02, RF-US-06).
import type { InferOutput } from "valibot";
import type { chargeAskSchema, offlineChoiceSchema, preferencesSchema, shortcutsSchema } from "./schemas";

// RF-CF-01: saved per user, the same on every device (ADR-0031 §7).
export type Preferences = InferOutput<typeof preferencesSchema>;

// RF-TE-26: the keys the person changed, the same on every computer (ADR-0058 §5).
export type Shortcuts = InferOutput<typeof shortcutsSchema>;

// RF-SC-02: whether the person's computers go on selling without internet.
export type OfflineChoice = InferOutput<typeof offlineChoiceSchema>;

// RF-VE-15: whether the person confirms before charging a sale.
export type ChargeAsk = InferOutput<typeof chargeAskSchema>;

// RF-US-06: the user's other device with the channel open (ADR-0030 §3), as Configuración shows it.
export interface LinkedPhone {
  // Shown as «Celular de <owner>».
  owner: string;
  // The computer it works for, shown on the phone as «<computer> · <lastSeen>».
  computer: string;
  lastSeen: string;
}

export interface Settings {
  account: { name: string; email: string; initials: string };
  fingerprint: { registeredOn: string } | null;
}
