// Tables of Ingreso (CU-01, ADR-0031 §3–4): the phone's passkeys. The computer's QR codes live in memory (ADR-0053 §7).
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
}
