// RF-RS-67 ADR-0063: linking an employee's phone, in person. Whoever may issue asks for a QR (newPhoneCode, with their fingerprint); the phone that reads it learns whose
// it will be (readPhoneCode), once: another one that reads the same QR finds nothing; and it registers its passkey (savePhone), in the name of who asked for the QR. The code goes after
// the «#» of the address, which never reaches a log.
import { randomBytes } from "node:crypto";
import type { Context } from "hono";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { events } from "@backend/app/events";
import { recordFailure } from "@backend/app/recordFailure";
import { deliverAppMail } from "@backend/app/sendAppMail";
import { shopClock } from "@backend/app/shopClock";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { addPhone } from "@modules/payslip/server/addPhone";
import { payslipRefusals } from "@modules/payslip/server/payslipRefusals";
import { readBusinesses, readEmployees } from "@modules/payslip/server/readPeople";
import { readPhones } from "@modules/payslip/server/readPhones";
import type { StoredBusiness } from "@modules/payslip/shared/payrollViews";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { SignedInSession } from "@modules/signin/server/signinSetup";
import { mailUses } from "@shared/mail/mailUses";
import { plainName } from "@shared/payslips/plainName";
import type { PhoneAsk, PhoneCode } from "@shared/payslips/types";
import { securityLimits } from "@shared/security/securityLimits";
import { createOnceMemory } from "./onceMemory";
import { payslipDb, payslipWrite } from "./payslipWrite";
import { phoneKeys } from "./phoneKeys";

const { phoneCodeSeconds, phoneAnswerMinutes, receiptPageWaiting: most, phonesPerEmployee } = securityLimits;

interface Linking {
  employeeId: string;
  // As they were when the QR was asked for: with another CUIL, it may be somebody else by now.
  taxId: string;
  // Who asked for it: the phone is linked in their name.
  asker: SignedInSession;
}
const codes = createOnceMemory<Linking>({ lastsMs: phoneCodeSeconds * 1000, most });
const tickets = createOnceMemory<Linking & { challenge: string }>({
  lastsMs: phoneAnswerMinutes * 60_000,
  most,
});
const newSecret = (): string => randomBytes(24).toString("base64url");

const codeGone = (): ApiError => new ApiError(410, "phone_code_gone", "The code no longer serves.");

interface Person {
  employee: string;
  email: string | null;
  taxId: string;
  business: string;
}
const personOf = async (c: Context<AppEnv>, employeeId: string): Promise<Person> => {
  const employee = (await readEmployees(payslipDb(c))).find(({ id }) => id === employeeId);
  if (!employee) throw payslipRefusals.notFound();
  const businesses = await readBusinesses(payslipDb(c));
  // An employee is always of one that is there.
  const business = businesses.find(({ id }) => id === employee.businessId) as StoredBusiness;
  const { name, email, taxId } = employee;
  return { employee: name, email, taxId, business: business.tradeName ?? business.legalName };
};
const stillThey = async (c: Context<AppEnv>, { employeeId, taxId }: Linking): Promise<Person> => {
  const person = await personOf(c, employeeId);
  if (person.taxId !== taxId) throw codeGone();
  return person;
};

const newPhoneCode = async (c: Context<AppEnv>, employeeId: string): Promise<PhoneCode> => {
  const { taxId } = await personOf(c, employeeId);
  const phones = await readPhones(payslipDb(c), employeeId);
  if (phones.length >= phonesPerEmployee) throw payslipRefusals.tooManyPhones();
  const code = newSecret();
  codes.put(code, { employeeId, taxId, asker: c.var.session }, c.var.clock());
  return { code };
};

const readPhoneCode = async (c: Context<AppEnv>, code: string): Promise<PhoneAsk> => {
  const linking = codes.take(code, c.var.clock());
  if (!linking) throw codeGone();
  const { employeeId, asker } = linking;
  const { employee: name, business } = await stillThey(c, linking);
  const employee = plainName(name);
  const options = await phoneKeys.toLink(c, { employeeId, employee });
  const ticket = newSecret();
  tickets.put(ticket, { ...linking, challenge: options.challenge }, c.var.clock());
  await events.send(asker.userId, "employeePhone", { employeeId, step: "read" });
  return { employee, business, ticket, options };
};

// To the address they gave, so a phone linked behind their back does not go unseen. Without a mailbox or an address the phone is linked all the same.
const tellThem = async (c: Context<AppEnv>, employeeId: string, person: Person): Promise<void> => {
  const { email: to, business, employee } = person;
  if (to === null) return;
  const now = c.var.clock();
  const when = `${dayMonthYear(businessDay(now))} a las ${shopClock(now)}`;
  const mail = { use: mailUses.payslipPhone, params: { business, employee, when }, to, targetId: employeeId };
  // It is already linked: an error here would tell them it was not.
  await deliverAppMail(c, mail).catch(async (error: unknown) => {
    if (error instanceof ApiError) return;
    console.error(error);
    await recordFailure(c.var, { where: "correo de celular vinculado", error });
  });
};

const savePhone = async (
  c: Context<AppEnv>,
  { ticket, passkey }: { ticket: string; passkey: RegistrationResponseJSON },
): Promise<{ isLinked: true }> => {
  const linking = tickets.take(ticket, c.var.clock());
  if (!linking) throw codeGone();
  const { employeeId, challenge, asker } = linking;
  const key = await phoneKeys.linked(c, passkey, challenge);
  if (!key) throw new ApiError(400, "phone_not_linked", "The phone was not linked.");
  const person = await stillThey(c, linking);
  // For Actividad and the mail: nobody signs in with this.
  c.set("session", asker);
  await payslipWrite(c, (write) => addPhone(write, employeeId, { key, most: phonesPerEmployee }));
  await events.send(asker.userId, "employeePhone", { employeeId, step: "linked" });
  await tellThem(c, employeeId, person);
  return { isLinked: true };
};

export const linkPhone = { newPhoneCode, readPhoneCode, savePhone };
