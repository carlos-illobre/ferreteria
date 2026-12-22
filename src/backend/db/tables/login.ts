// Tables of Ingreso (CU-01, ADR-0031 §4): the one-use QR codes of the computer. The phone's passkeys are the sign-in
// module's (ADR-0053 §5).
export interface LoginTables {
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
