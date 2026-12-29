// RF-RS-60: where the law and the agreement leave room, the accountant says how it is counted. What comes proposed is not
// confirmed (docs/analisis/recibos-de-sueldo.md §3).
export interface CountingChoices {
  // Extra time and holidays worked on the sums that pay no contributions: a line that pays none either, or added to the
  // taxable one.
  extrasOnFixedSum: "nonTaxable" | "taxable";
  // An absence also lowers those sums.
  absenceLowersFixedSum: boolean;
  // The attendance pay is also worked out on the extra time and the holidays, and on what was agreed above the scale.
  attendanceCountsExtras: boolean;
  attendanceCountsAgreed: boolean;
  // The cash shortage has attendance too: the circular says so of arts. 23 and 36, and nothing of art. 30.
  attendanceCountsCash: boolean;
  // The cash shortage and the kilometres are paid on top of the pay agreed, which is for a month without news (RF-RS-57).
  isTaskPayOnTop: boolean;
  // A holiday at home: a thirtieth less and a twenty-fifth more, or nothing.
  holidayOff: "difference" | "nothing";
  // The hours of someone part time up to the full week, with the 50 % on top or without it.
  hasSurchargeAboveDay: boolean;
  // «A cuenta de futuros aumentos» also takes in the new years of seniority.
  isSeniorityAbsorbed: boolean;
  // A month worked in part: its days out of 30, or the calendar's.
  partialMonth: "thirty" | "calendar";
  // In that month, the greatest base in proportion to the days.
  isCapByDays: boolean;
  // The yearly bonus has limits of its own: half of the month's, by the days of the half-year.
  isBonusApart: boolean;
  // An absence also lowers the $ 7.003,68 taken off the business's base.
  absenceLowersCut: boolean;
  // Where the receipt's summary puts OSECAC's fixed amount.
  agreementHealthGroup: "health" | "union";
}

export const proposedChoices: CountingChoices = {
  ...{ extrasOnFixedSum: "nonTaxable", absenceLowersFixedSum: true },
  ...{ attendanceCountsExtras: true, attendanceCountsAgreed: true, attendanceCountsCash: false },
  isTaskPayOnTop: true,
  ...{ holidayOff: "difference" },
  ...{ hasSurchargeAboveDay: false, isSeniorityAbsorbed: false },
  ...{
    partialMonth: "thirty",
    isCapByDays: true,
    isBonusApart: true,
    absenceLowersCut: true,
    agreementHealthGroup: "health",
  },
};
