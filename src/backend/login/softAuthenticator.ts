// Tests only (ADR-0046): a passkey made in software, so a test goes through @simplewebauthn/server's real checks
// (ADR-0031 §3) without a phone: it registers once (an attestation "none") and then signs each challenge.
import { createHash, generateKeyPairSync, randomBytes, sign } from "node:crypto";
import { isoCBOR } from "@simplewebauthn/server/helpers";

export interface SoftAuthenticator {
  // The answer of navigator.credentials.create() to that challenge.
  register: (challenge: string) => object;
  // The answer of navigator.credentials.get() to that challenge, with the user verified.
  assert: (challenge: string) => object;
}

const origin = "http://localhost";
const rpId = "localhost";
// Flags: user present and verified (0x05); with the credential attached (0x45).
const verified = 0x05;
const withCredential = 0x45;

const b64u = (bytes: Uint8Array): string => Buffer.from(bytes).toString("base64url");
const sha256 = (data: Uint8Array | string): Buffer => createHash("sha256").update(data).digest();
const clientData = (type: string, challenge: string): Buffer =>
  Buffer.from(JSON.stringify({ type, challenge, origin, crossOrigin: false }));

// The public key as COSE (EC2, P-256, ES256).
const coseOf = (jwk: { x: string; y: string }): Uint8Array =>
  isoCBOR.encode(
    new Map<number, number | Uint8Array>([
      [1, 2],
      [3, -7],
      [-1, 1],
      [-2, new Uint8Array(Buffer.from(jwk.x, "base64url"))],
      [-3, new Uint8Array(Buffer.from(jwk.y, "base64url"))],
    ]),
  );

const counterOf = (value: number): Buffer => {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32BE(value);
  return bytes;
};

const attestationOf = (authData: Buffer): Uint8Array =>
  isoCBOR.encode(
    new Map<string, string | Map<string, string> | Uint8Array>([
      ["fmt", "none"],
      ["attStmt", new Map<string, string>()],
      ["authData", new Uint8Array(authData)],
    ]),
  );

export const softAuthenticator = (): SoftAuthenticator => {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const id = randomBytes(16);
  const credential = { id: b64u(id), rawId: b64u(id), type: "public-key", clientExtensionResults: {} };
  let counter = 0;
  const register = (challenge: string): object => {
    const idLength = Buffer.alloc(2);
    idLength.writeUInt16BE(id.length);
    // A P-256 public key always has both coordinates.
    const cose = coseOf(publicKey.export({ format: "jwk" }) as { x: string; y: string });
    const head = [sha256(rpId), Buffer.from([withCredential]), counterOf(counter), Buffer.alloc(16)];
    const authData = Buffer.concat([...head, idLength, id, cose]);
    const response = { clientDataJSON: b64u(clientData("webauthn.create", challenge)) };
    return { ...credential, response: { ...response, attestationObject: b64u(attestationOf(authData)) } };
  };
  const assert = (challenge: string): object => {
    counter += 1;
    const data = clientData("webauthn.get", challenge);
    const authData = Buffer.concat([sha256(rpId), Buffer.from([verified]), counterOf(counter)]);
    const signature = sign("sha256", Buffer.concat([authData, sha256(data)]), privateKey);
    const response = { clientDataJSON: b64u(data), authenticatorData: b64u(authData) };
    return { ...credential, response: { ...response, signature: b64u(signature) } };
  };
  return { register, assert };
};
