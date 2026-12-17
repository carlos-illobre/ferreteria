// The time of an instant on the shop's clock, «09:12» (ADR-0023 §5), whatever the server's zone.
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Argentina/Buenos_Aires",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export const shopClock = (instant: Date): string => clock.format(instant);
