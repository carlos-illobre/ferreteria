// RF-AU-15 (ADR-0050 §7): the day lowered years start to apply, a week from now on the shop's calendar, as the
// question before saving says it («18 de diciembre»). The server answers the same day once saved.
import { loweringDays } from "@shared/audit/auditSettings";

const dayMonth = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "long",
  timeZone: "America/Argentina/Buenos_Aires",
});

export const loweringDay = (now: Date): string =>
  dayMonth.format(new Date(now.getTime() + loweringDays * 24 * 60 * 60 * 1000));
