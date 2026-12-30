// ADR-0031 §4: the challenge the answer says it signed; the check of the signature then proves it.
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";

export const answeredIn = ({ response }: Pick<AuthenticationResponseJSON, "response">): string => {
  try {
    const client = JSON.parse(Buffer.from(response.clientDataJSON, "base64url").toString()) as object;
    return String((client as { challenge?: unknown }).challenge);
  } catch {
    return "";
  }
};
