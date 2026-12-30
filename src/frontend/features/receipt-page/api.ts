// RF-RS-67 to RF-RS-70 ADR-0063: the page against the server, by POST: neither the token, nor the code, nor the receipt is ever in an address. Its own requests and not the app's client: no key, no
// measures, nobody signed in.
import { HttpError } from "@lib/http/HttpError";
import { apiVersionHeader, type ErrorBody } from "@modules/request-guard/shared/protocol";
import { createPasskey, signWithPasskey } from "@modules/signin/client/passkeyCeremony";
import { apiVersion } from "@shared/api-version";
import { receiptUntilHeader } from "@shared/payslips/receiptUntilHeader";
import type { PhoneAsk } from "@shared/payslips/types";

const failureOf = async (response: Response): Promise<HttpError> => {
  const sent = ((await response.json().catch(() => null)) ?? {}) as Partial<ErrorBody>;
  const { status, statusText } = response;
  return new HttpError({
    ...{ kind: "saveFailed", status, code: sent.code ?? null, message: sent.message ?? statusText },
  });
};

const ask = async (path: string, body: object): Promise<Response> => {
  const response = await fetch(`/api/payslips/page/${path}`, {
    ...{ method: "POST", body: JSON.stringify(body), cache: "no-store", credentials: "omit" },
    headers: { "Content-Type": "application/json", [apiVersionHeader]: String(apiVersion) },
  }).catch((error: unknown) => {
    throw new HttpError({ kind: "offline", status: 0, code: null, message: String(error) });
  });
  if (!response.ok) throw await failureOf(response);
  return response;
};

export const readCode = async (code: string): Promise<PhoneAsk> =>
  (await ask("phone/read", { code })).json() as Promise<PhoneAsk>;

export const savePhone = async ({ ticket, options }: PhoneAsk): Promise<void> => {
  const passkey = await createPasskey(options as Parameters<typeof createPasskey>[0]);
  await ask("phone/save", { ticket, passkey });
};

export interface OpenedReceipt {
  file: Blob;
  // The last day the link opens it.
  until: string;
}

export const getReceipt = async (token: string): Promise<OpenedReceipt> => {
  const options = (await (await ask("challenge", {})).json()) as Parameters<typeof signWithPasskey>[0];
  const assertion = await signWithPasskey(options);
  const opened = await ask("open", { token, assertion });
  return { file: await opened.blob(), until: String(opened.headers.get(receiptUntilHeader)) };
};
