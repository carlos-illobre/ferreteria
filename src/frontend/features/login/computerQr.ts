// RF-US-02 (ADR-0031 §4): the computer's code as the screen uses it: its QR's modules, the secret that only this
// computer keeps, and how many seconds it lasts.
export interface ComputerQr {
  modules: string;
  secret: string;
  seconds: number;
}

// RF-US-29: the code that confirms who acts on this computer; whether the person has a fingerprint to approve it with.
export interface ConfirmQr extends ComputerQr {
  hasFingerprint: boolean;
}
