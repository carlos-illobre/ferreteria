// The contract of Ingreso (CU-01, ADR-0031 §1 and §3, ADR-0028 §3): what the client sends to sign in, checked by
// the server. The fingerprint answers are WebAuthn's JSON, as @simplewebauthn/browser builds them.
import * as v from "valibot";

// RF-US-05, RF-US-09: the kind of device decides how long the session lasts and whether it locks each day.
export const deviceSchema = v.picklist(["phone", "computer"]);

// RNF-30: a passkey's attestation with its certificates (Windows Hello signs with the TPM) fits easily.
const base64url = v.pipe(v.string(), v.regex(/^[A-Za-z0-9_-]+$/), v.maxLength(16_384));
const transports = ["ble", "cable", "hybrid", "internal", "nfc", "smart-card", "usb"] as const;
const transportsSchema = v.pipe(v.array(v.picklist(transports)), v.maxLength(transports.length));
const credentialFields = {
  id: base64url,
  rawId: base64url,
  type: v.literal("public-key"),
  authenticatorAttachment: v.exactOptional(v.picklist(["platform", "cross-platform"])),
  clientExtensionResults: v.object({}),
};

// ADR-0031 §3: the fingerprint registered on the phone after its first sign-in with Google.
export const registrationSchema = v.object({
  ...credentialFields,
  response: v.object({
    clientDataJSON: base64url,
    attestationObject: base64url,
    transports: v.exactOptional(transportsSchema),
  }),
});

// RF-US-09: the fingerprint put on the phone the first time of each day.
export const authenticationSchema = v.object({
  ...credentialFields,
  response: v.object({
    clientDataJSON: base64url,
    authenticatorData: base64url,
    signature: base64url,
    userHandle: v.exactOptional(base64url),
  }),
});

// RF-US-02 (ADR-0031 §4): the computer's one-time code as the phone read it from the QR: 16 random bytes.
export const computerCodeSchema = v.object({ code: v.pipe(v.string(), v.regex(/^[A-Za-z0-9_-]{22}$/)) });

// The secret only the computer that asked for the code knows (32 random bytes): without it the code opens nothing.
export const codeSecretSchema = v.object({ secret: v.pipe(v.string(), v.regex(/^[A-Za-z0-9_-]{43}$/)) });

// What the computer already knows of its code: it waits for what comes after.
export const codeWaitSchema = v.object({
  ...codeSecretSchema.entries,
  after: v.picklist(["new", "read"]),
});

// RF-US-02 (ADR-0031 §4): the fingerprint that approves the computer's code, answering the challenge kept with it.
export const approvalSchema = v.object({ ...computerCodeSchema.entries, assertion: authenticationSchema });

// RF-US-29, RNF-29: the screen a Google confirmation goes back to: only a path of the app's own («/admin»,
// «/roles/x»), never another site.
export const confirmBackSchema = v.pipe(v.string(), v.maxLength(200), v.regex(/^\/(?:[\w-]+\/)*[\w-]*$/));

// RF-US-29 (ADR-0047 §8): the computer asks this session's Google confirmation, to come back to that screen.
export const googleConfirmSchema = v.object({ back: confirmBackSchema });
