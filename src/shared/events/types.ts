// What the server tells a user's open screens through GET /api/events (ADR-0030): event name → data. A
// feature that sends an event adds its line here.
export interface ServerEvents {
  // «Celular conectado» on the computer (ADR-0030 §3): the user's phone has the channel open.
  presence: { isPhoneConnected: boolean };
}
