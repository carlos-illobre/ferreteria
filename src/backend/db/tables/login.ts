// Tables of Ingreso (CU-01, ADR-0031 §3–4): the phone's passkeys and the one-use QR codes of the computer.
export interface LoginTables {
  // Removing a user removes its passkeys (ADR-0031 §5).
  passkey: {
    // The credential id, base64url.
    id: string;
    user_id: string;
    public_key: string;
    // The signature counter WebAuthn checks.
    counter: number;
    // The transports the authenticator declared, as a JSON array.
    transports: string;
    created_at: string;
  };
  // Valid 60 s; redeemed once, then deleted (RF-US-09).
  login_code: {
    // The public id that goes in the QR.
    id: string;
    // Only the computer knows the secret; the server keeps its hash.
    secret_hash: string;
    // null until the phone approves it with the fingerprint.
    user_id: string | null;
    expires_at: string;
    created_at: string;
  };
}
