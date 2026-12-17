// RF-US-02 (ADR-0031 §4): the computer's code as the screen uses it: its QR's modules, the secret that only this
// computer keeps, and how many seconds it lasts.
export interface ComputerQr {
  modules: string;
  secret: string;
  seconds: number;
}
