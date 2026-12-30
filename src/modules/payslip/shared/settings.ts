// RF-RS-60 RF-RS-64 ADR-0061 §3: every datum the accountant fills in once, whose it is and what may be written in it.
import * as v from "valibot";
import { centsSchema, countSchema, daySchema, rateSchema, someCentsSchema } from "./amountSchemas";
import { categories } from "./commerceScale";
import { shownText } from "./shownText";
import { typedWrong } from "./typedWrong";

export type OwnerKind = "agreement" | "business" | "employee";

const setting = <T extends v.GenericSchema>(
  owner: OwnerKind,
  schema: T,
): { owner: OwnerKind; schema: T; isOptional: boolean } => ({
  ...{ owner, schema, isOptional: false },
});
// Left empty, it is an answer: it is never missing (RF-RS-61).
const optional = <T extends v.GenericSchema>(owner: OwnerKind, schema: T) => ({
  ...{ ...setting(owner, schema), isOptional: true },
});

const halfHours = v.pipe(v.number(), v.multipleOf(0.5, typedWrong), v.gtValue(0), v.maxValue(48));
const hours = v.pipe(
  v.strictObject({ hours: halfHours, fullWeek: halfHours }),
  v.check((week) => week.hours <= week.fullWeek, typedWrong),
);
const agreedPay = v.variant("as", [
  v.strictObject({ as: v.literal("none") }),
  v.strictObject({ as: v.literal("net"), cents: someCentsSchema }),
  v.strictObject({ as: v.literal("gross"), cents: someCentsSchema }),
]);
// Voluntary, what is added to the scale is confirmed once, and it is of the pay agreed it was worked out for: neither another
// scale nor another month moves it (RF-RS-57).
const agreedKind = v.variant("kind", [
  v.strictObject({ kind: v.literal("onAccount") }),
  v.strictObject({ kind: v.literal("voluntary"), extra: centsSchema, pay: agreedPay }),
]);
const law = v.strictObject({
  ...{ pensionRate: rateSchema, pamiRate: rateSchema, healthRate: rateSchema },
  ...{ employerHealthRate: rateSchema, yearRate: rateSchema, daysForHoliday: countSchema(31) },
});
// Its split depends on the certificate: it is of the one it was confirmed with.
const contributions = v.strictObject({
  hasCertificate: v.boolean(),
  ...{ socialSecurityRate: rateSchema, employerPamiRate: rateSchema, laborFundRate: rateSchema },
  contributionCut: centsSchema,
});
const bases = v.pipe(
  v.strictObject({ least: someCentsSchema, greatest: someCentsSchema }),
  v.check(({ least, greatest }) => least < greatest, typedWrong),
);

export const settings = {
  category: setting("employee", v.picklist(categories.map(({ id }) => id))),
  seniorityFrom: setting("employee", daySchema),
  hours: setting("employee", hours),
  agreedPay: setting("employee", agreedPay),
  agreedKind: setting("employee", agreedKind),
  dues: setting("employee", v.strictObject({ unionRate: rateSchema, federationRate: rateSchema })),
  collectsMoney: setting("employee", v.boolean()),
  dressesWindows: setting("employee", v.boolean()),
  drivesFar: setting("employee", v.boolean()),
  // As the receipt names it; null, only «Obra social».
  healthInsurer: optional("employee", v.nullable(shownText(40))),
  // Whether it has a MiPyME certificate in force, and how many people it employs.
  certificate: setting("business", v.boolean()),
  // Where the contributions are deposited: the receipt has to say it (RF-RS-33).
  depositBank: setting("business", shownText(40)),
  payroll: setting("business", countSchema(10_000)),
  contributions: setting("business", contributions),
  workRisk: setting("business", v.strictObject({ rate: rateSchema, cents: centsSchema })),
  lifeInsurance: setting("business", centsSchema),
  agreementHealth: setting("business", centsSchema),
  trainingRate: setting("business", rateSchema),
  retirementRate: setting("business", rateSchema),
  agreementLife: setting("business", centsSchema),
  incomeTaxFrom: setting("business", someCentsSchema),
  hoursInMonth: setting("business", countSchema(300)),
  daysForAbsence: setting("business", countSchema(31)),
  "choice.extrasOnFixedSum": setting("business", v.picklist(["nonTaxable", "taxable"])),
  "choice.absenceLowersFixedSum": setting("business", v.boolean()),
  "choice.attendanceCountsExtras": setting("business", v.boolean()),
  "choice.attendanceCountsAgreed": setting("business", v.boolean()),
  "choice.attendanceCountsCash": setting("business", v.boolean()),
  "choice.isTaskPayOnTop": setting("business", v.boolean()),
  "choice.holidayOff": setting("business", v.picklist(["difference", "nothing"])),
  "choice.hasSurchargeAboveDay": setting("business", v.boolean()),
  "choice.isSeniorityAbsorbed": setting("business", v.boolean()),
  "choice.partialMonth": setting("business", v.picklist(["thirty", "calendar"])),
  "choice.isCapByDays": setting("business", v.boolean()),
  "choice.isBonusApart": setting("business", v.boolean()),
  "choice.absenceLowersCut": setting("business", v.boolean()),
  "choice.agreementHealthGroup": setting("business", v.picklist(["health", "union"])),
  law: setting("agreement", law),
  // Of one month: ANSES renews them, and they are asked for only near them (RF-RS-22).
  bases: setting("agreement", bases),
};

export type SettingId = keyof typeof settings;
export type Contents = { [S in SettingId]: v.InferOutput<(typeof settings)[S]["schema"]> };
export const settingIds = Object.keys(settings) as SettingId[];
