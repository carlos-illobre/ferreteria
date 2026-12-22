// The range of the shop's hours (RF-CF-03, RF-CF-04): times every half hour, from 00:00 to 23:30. A business
// limit, not a security one: no copy depends on how early or late the shop opens.
export const shopHoursLimits = {
  stepMinutes: 30,
  lastMinute: 23 * 60 + 30,
} as const;
