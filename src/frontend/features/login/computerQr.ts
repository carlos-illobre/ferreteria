// RF-US-02 (ADR-0031 §4): the computer's code as the screen uses it: its QR's drawing (the modules, without the finder
// squares, and how many there are on each side), the secret that only this computer keeps, and how many seconds it lasts.
export interface QrDrawing {
  modules: string;
  size: number;
}

export interface ComputerQr extends QrDrawing {
  secret: string;
  seconds: number;
}

// RF-US-29: the code that confirms who acts on this computer; whether the person has a fingerprint to approve it with.
export interface ConfirmQr extends ComputerQr {
  hasFingerprint: boolean;
}
