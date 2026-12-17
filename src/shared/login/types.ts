// What Ingreso exchanges with the client (CU-01, ADR-0031): who is signed in and their fingerprint, and how a
// sign-in with Google ended.
import type { InferOutput } from "valibot";
import type { Settings } from "../settings/types";
import type { deviceSchema } from "./schemas";

export type Device = InferOutput<typeof deviceSchema>;

// The signed-in user as the frame and Configuración show them (CU-02).
export type Account = Pick<Settings, "account" | "fingerprint">;

// How the return from Google ended, in ?google= of /login: in, an account nobody authorized (CU-01 step 2), too
// many failed attempts from this address (ADR-0031 §8), or anything else (cancelled, a forged answer).
export type GoogleResult = "in" | "denied" | "limited" | "failed";
