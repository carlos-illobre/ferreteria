// RF-RS-67 ADR-0063: linking an employee's phone, in person. Whoever may issue asks for a QR (newPhoneCode, with their fingerprint); the phone that reads it learns whose
// it will be (readPhoneCode), once: another one that reads the same QR finds nothing; and it registers its passkey (savePhone), in the name of who asked for the QR. The code goes after
// the «#» of the address, which never reaches a log. Taking a phone off (unlinkPhone) ends the ones under way too (phoneLinkings).
import type { Context } from "hono";
import type { Kysely } from "kysely";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import type { AppEnv } from "@backend/app/appEnv";
import { auditReasons } from "@backend/app/auditReasons";
import { businessDay } from "@backend/app/businessDay";
import { events } from "@backend/app/events";
import { recordFailure } from "@backend/app/recordFailure";
import { signin } from "@backend/app/signin";
import { deliverAppMail } from "@backend/app/sendAppMail";
import { shopClock } from "@backend/app/shopClock";
import type { Database } from "@backend/db/schema";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { addPhone, type PhoneKey } from "@modules/payslip/server/addPhone";
import type { PayslipWrite } from "@modules/payslip/server/payslipWrite";
import { payslipRefusals } from "@modules/payslip/server/payslipRefusals";
import { readBusinesses, readEmployees } from "@modules/payslip/server/readPeople";
import { readPhones } from "@modules/payslip/server/readPhones";
import { removePhone } from "@modules/payslip/server/removePhone";
import type { PayslipTables } from "@modules/payslip/server/tables";
import type { StoredBusiness } from "@modules/payslip/shared/payrollViews";
import { ApiError } from "@modules/request-guard/server/apiError";
import { mailUses } from "@shared/mail/mailUses";
import { plainName } from "@shared/payslips/plainName";
import type { PhoneAsk, PhoneCode } from "@shared/payslips/types";
import { securityLimits } from "@shared/security/securityLimits";
import { mayStillLink } from "./mayStillLink";
import { payslipDb, payslipWrite } from "./payslipWrite";
import { phoneKeys } from "./phoneKeys";
import { type Linking, phoneLinkings } from "./phoneLinkings";

const { phonesPerEmployee } = securityLimits;

const codeGone = (): ApiError => new ApiError(410, "phone_code_gone", "The code no longer serves.");

interface Person {
  employee: string;
  email: string | null;
  taxId: string;
  business: string;
}
const personOf = async (db: Kysely<PayslipTables>, employeeId: string): Promise<Person> => {
  const employee = (await readEmployees(db)).find(({ id }) => id === employeeId);
  if (!employee) throw payslipRefusals.notFound();
  const businesses = await readBusinesses(db);
  // An employee is always of one that is there.
  const business = businesses.find(({ id }) => id === employee.businessId) as StoredBusiness;
  const { name, email, taxId } = employee;
  return { employee: name, email, taxId, business: business.tradeName ?? business.legalName };
};
const stillThey = async (
  db: Kysely<PayslipTables>,
  { employeeId, taxId }: Pick<Linking, "employeeId" | "taxId">,
): Promise<Person> => {
  const person = await personOf(db, employeeId);
  if (person.taxId !== taxId) throw codeGone();
  return person;
};

const newPhoneCode = async (c: Context<AppEnv>, employeeId: string): Promise<PhoneCode> => {
  const { taxId } = await personOf(payslipDb(c), employeeId);
  const phones = await readPhones(payslipDb(c), employeeId);
  if (phones.length >= phonesPerEmployee) throw payslipRefusals.tooManyPhones();
  const reasons = (await auditReasons(c))([]);
  const asked = { asker: c.var.session, sessionHash: signin.tokenHashOf(c), reasons };
  return { code: phoneLinkings.start({ employeeId, taxId, ...asked }, c.var.clock()) };
};

const readPhoneCode = async (c: Context<AppEnv>, code: string): Promise<PhoneAsk> => {
  const linking = phoneLinkings.read(code, c.var.clock());
  if (!linking) throw codeGone();
  const { employeeId, asker } = linking;
  const { employee: name, business } = await stillThey(payslipDb(c), linking);
  const employee = plainName(name);
  const options = await phoneKeys.toLink(c, { employeeId, employee, business });
  const ticket = phoneLinkings.wait({ linking, challenge: options.challenge }, c.var.clock());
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

// Checked again with nothing in between: it is still the last QR, whoever showed it still may, and the employee is the same person.
const saveKey = async (
  c: Context<AppEnv>,
  { write, linking, key }: { write: PayslipWrite; linking: Linking; key: PhoneKey },
): Promise<Person> => {
  const { employeeId, asker, reasons } = linking;
  const db = write.db as unknown as Kysely<Database>;
  if (!phoneLinkings.isLive(linking) || !(await mayStillLink(db, linking, write.now))) throw codeGone();
  const person = await stillThey(write.db, linking);
  // For Actividad and the mail: nobody signs in with this.
  c.set("session", asker);
  c.set("allowedBefore", reasons);
  await addPhone(write, employeeId, { key, most: phonesPerEmployee });
  phoneLinkings.endAll(employeeId);
  return person;
};

const savePhone = async (
  c: Context<AppEnv>,
  { ticket, passkey }: { ticket: string; passkey: RegistrationResponseJSON },
): Promise<{ isLinked: true }> => {
  const answering = phoneLinkings.answer(ticket, c.var.clock());
  if (!answering) throw codeGone();
  const { linking, challenge } = answering;
  const { employeeId, asker } = linking;
  const key = await phoneKeys.linked(c, passkey, challenge);
  if (!key) throw new ApiError(400, "phone_not_linked", "The phone was not linked.");
  const person = await payslipWrite(c, (write) => saveKey(c, { write, linking, key }), asker.userId);
  await events.send(asker.userId, "employeePhone", { employeeId, step: "linked" });
  await tellThem(c, employeeId, person);
  return { isLinked: true };
};

const unlinkPhone = async (c: Context<AppEnv>, phone: { id: string; employeeId: string }): Promise<void> =>
  payslipWrite(c, async (write) => {
    await removePhone(write, phone);
    phoneLinkings.endAll(phone.employeeId);
  });

export const linkPhone = { newPhoneCode, readPhoneCode, savePhone, unlinkPhone };
