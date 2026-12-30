// RF-RS-67 ADR-0063: the passkey of an employee's phone (WebAuthn, always with the fingerprint, the face or the phone's own code). It is of the payslip module's table, never of the accounts': no
// session comes out of it. The phone keeps it with whose it is, so opening a receipt names no key nor person: the options are the same for anybody.
import type { Context } from "hono";
import {
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
  generateAuthenticationOptions,
  generateRegistrationOptions,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
  type RegistrationResponseJSON,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import type { AppEnv } from "@backend/app/appEnv";
import type { PhoneKey } from "@modules/payslip/server/addPhone";
import { siteOrigin } from "@modules/signin/server/siteOrigin";
import { payslipDb } from "./payslipWrite";

const transportsOf = (stored: string): AuthenticatorTransport[] =>
  JSON.parse(stored) as AuthenticatorTransport[];

const expectedOf = (c: Context<AppEnv>) => {
  const { origin, rpID } = siteOrigin(c);
  return { expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true };
};

const toLink = async (
  c: Context<AppEnv>,
  { employeeId, employee, business }: { employeeId: string; employee: string; business: string },
): Promise<PublicKeyCredentialCreationOptionsJSON> => {
  const phones = payslipDb(c).selectFrom("payslip_phone").select(["id", "transports"]);
  const known = await phones.where("employee_id", "=", employeeId).execute();
  return generateRegistrationOptions({
    ...{ rpName: "Recibos de sueldo", rpID: siteOrigin(c).rpID, attestationType: "none" },
    // Never an account's id, whose passkeys are of the same site.
    userID: new TextEncoder().encode(`payslips:${employeeId}`),
    // With the business: one person may work for two, and their phone shows the two keys.
    userName: `Recibos de sueldo · ${employee} · ${business}`,
    excludeCredentials: known.map(({ id, transports }) => ({ id, transports: transportsOf(transports) })),
    authenticatorSelection: {
      ...{ authenticatorAttachment: "platform", residentKey: "required", userVerification: "required" },
    },
  });
};

const linked = async (
  c: Context<AppEnv>,
  response: RegistrationResponseJSON,
  expectedChallenge: string,
): Promise<PhoneKey | null> => {
  const checking = verifyRegistrationResponse({ response, expectedChallenge, ...expectedOf(c) });
  const checked = await checking.catch(() => undefined);
  if (!checked?.verified) return null;
  const { credential } = checked.registrationInfo;
  return {
    ...{ id: credential.id, counter: credential.counter },
    public_key: Buffer.from(credential.publicKey).toString("base64url"),
    transports: JSON.stringify(credential.transports ?? []),
  };
};

const toOpen = (
  c: Context<AppEnv>,
  challenge: Uint8Array<ArrayBuffer>,
): Promise<PublicKeyCredentialRequestOptionsJSON> =>
  generateAuthenticationOptions({ challenge, rpID: siteOrigin(c).rpID, userVerification: "required" });

// Whose phone answered, once proved; null: nobody's.
const ownerOf = async (
  c: Context<AppEnv>,
  response: AuthenticationResponseJSON,
  expectedChallenge: string,
): Promise<string | null> => {
  const db = payslipDb(c);
  const phone = await db
    .selectFrom("payslip_phone")
    .selectAll()
    .where("id", "=", response.id)
    .executeTakeFirst();
  if (!phone) return null;
  const { id, counter, transports } = phone;
  const publicKey = new Uint8Array(Buffer.from(phone.public_key, "base64url"));
  const credential = { id, publicKey, counter, transports: transportsOf(transports) };
  const checking = verifyAuthenticationResponse({
    ...{ response, expectedChallenge, credential, ...expectedOf(c) },
  });
  const checked = await checking.catch(() => undefined);
  if (!checked?.verified) return null;
  const { newCounter } = checked.authenticationInfo;
  await db.updateTable("payslip_phone").set({ counter: newCounter }).where("id", "=", id).execute();
  return phone.employee_id;
};

export const phoneKeys = { toLink, linked, toOpen, ownerOf };
