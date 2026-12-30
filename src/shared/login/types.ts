// What Ingreso exchanges with the client about who is signed in (CU-02): their account, fingerprint and permissions
// (ADR-0047 §4). How they sign in is the sign-in module's (@modules/signin/shared/types).
import type { PermissionId } from "@modules/access/shared/types";
import type { Settings } from "../settings/types";

// The signed-in user as the frame and Configuración show them (CU-02).
export type Account = Pick<Settings, "account" | "fingerprint">;

// usual: production, or the tests' server; preproduction: a copy to try things; unknown: the server does not know
// (its environment is missing or misspelt), so it may be any of them and is never to be taken for the shop's.
export type Installation = "usual" | "preproduction" | "unknown";

// GET /api/login/installation, without a session (S7 UI-5): that word and nothing else.
export interface InstallationAnswer {
  installation: Installation;
}

// GET /api/login/account: the account and what it may do now, in the catalogue's order (ADR-0047 §4); the screens
// ask again on «permissionsChanged».
export interface SignedInAccount extends Account {
  permissions: PermissionId[];
  // Which session answers: its ref opens nothing (ADR-0050 §4); null on one from before refs. The device knows by it the
  // one the person left (S11 NEW-4).
  sessionRef: string | null;
  // RF-SC-02, RF-SC-11: whether this device goes on selling without internet, and how many hours since the last answer.
  offline: { isOn: boolean; hours: number };
  // RF-VE-15: whether they confirm before charging a sale.
  asksBeforeCharge: boolean;
}
