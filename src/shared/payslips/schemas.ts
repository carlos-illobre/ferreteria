// The contract of Recibos de sueldo (CU-26, ADR-0028 §3): what the client sends, checked by the server. What each datum takes is
// the payslip module's.
import * as v from "valibot";
import { daySchema, monthSchema } from "@modules/payslip/shared/amountSchemas";
import {
  correctionSchema,
  monthAmountsSchema,
  newsSchema,
  paymentSchema,
  reasonSchema,
} from "@modules/payslip/shared/receiptSchemas";
import { businessSchema, emailSchema, employeeSchema } from "@modules/payslip/shared/peopleSchemas";
import { scaleSchema } from "@modules/payslip/shared/scaleContent";
import { type SettingId, settings } from "@modules/payslip/shared/settings";
import { authenticationSchema, registrationSchema } from "@modules/signin/shared/schemas";
import { idSchema } from "../bounds/idSchema";

// The version on the screen; null for something new.
const seenSchema = v.pipe(v.number(), v.safeInteger(), v.minValue(1), v.maxValue(1e9));
const ref = { id: idSchema, seen: seenSchema };
// Somebody new has neither: the server gives the id.
const saving = <T extends v.GenericSchema>(data: T) =>
  v.pipe(
    v.object({ id: v.nullable(idSchema), seen: v.nullable(seenSchema), data }),
    v.check(({ id, seen }) => (id === null) === (seen === null)),
  );

export const saveBusinessSchema = saving(businessSchema);
export const saveEmployeeSchema = saving(employeeSchema);
export const changeEmailSchema = v.object({ ...ref, email: emailSchema });
// RF-RS-07: a PNG in base64, drawn again by the device; null takes it away. It fits in a common body, so nothing changes in Caddy:
// up to 70 KB, plenty for the 42 points it has on the sheet.
const logoText = v.pipe(v.string(), v.nonEmpty(), v.maxLength(95_000), v.regex(/^[A-Za-z0-9+/]+={0,2}$/));
export const saveLogoSchema = v.object({ ...ref, logo: v.nullable(logoText) });
export const saveScaleSchema = v.object({ seen: v.nullable(seenSchema), content: scaleSchema });

const contentSchemas = Object.values(settings).map(({ schema }) => schema);
export const saveSettingSchema = v.object({
  ownerId: idSchema,
  setting: v.picklist(Object.keys(settings) as SettingId[]),
  from: monthSchema,
  until: v.optional(monthSchema),
  seen: v.nullable(seenSchema),
  // Bounded here as any of them; the module checks it as its own datum's.
  content: v.union(contentSchemas),
});

// CU-26 ADR-0061 §4: the receipts. Each step takes the version on the screen.
export const refSchema = v.object(ref);
// employeeId: only theirs, in place of a voided one.
export const makeReceiptsSchema = v.object({ month: monthSchema, employeeId: v.optional(idSchema) });
export const saveNewsSchema = v.object({ ...ref, news: newsSchema });
export const saveAmountsSchema = v.object({ ...ref, amounts: monthAmountsSchema });
export const correctLineSchema = v.object({ ...ref, correction: correctionSchema });
export const issueReceiptSchema = v.object({ ...ref, payment: paymentSchema });
export const markSignedSchema = v.object({ ...ref, signedOn: v.nullable(daySchema) });
// to: the address on the screen; if it is another by now, nothing is sent (RF-RS-38).
export const mailReceiptSchema = v.object({ ...ref, to: emailSchema.wrapped });
export const voidReceiptSchema = v.object({ ...ref, reason: reasonSchema });

// RF-RS-67 ADR-0063: linking an employee's phone, and taking it off. phoneId: its passkey's.
const phoneIdSchema = v.pipe(v.string(), v.regex(/^[A-Za-z0-9_-]+$/), v.maxLength(1400));
export const linkPhoneSchema = v.object({ employeeId: idSchema });
export const unlinkPhoneSchema = v.object({ employeeId: idSchema, phoneId: phoneIdSchema });
// Without a session: what the QR or the mail says. Whatever comes, one that opens nothing gets the same answer.
const secretSchema = v.pipe(v.string(), v.maxLength(200));
export const readPhoneCodeSchema = v.object({ code: secretSchema });
export const savePhoneSchema = v.object({ ticket: secretSchema, passkey: registrationSchema });
export const openLinkSchema = v.object({ token: secretSchema, assertion: authenticationSchema });
