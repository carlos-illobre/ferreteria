// CU-01: who is signed in, for the frame (its name, email and initials). It comes from the server when the app
// starts; without a session (never signed in, the computer's Chrome was closed, the phone's new day, RF-US-09)
// the app opens Ingreso. Never personal data in the code (docs/ux/lineamientos.md): the user comes from the server.
import { signal } from "@preact/signals";
import { HttpError } from "@lib/http/HttpError";
import { deleteSession, getAccount } from "@features/login/api";
import type { Account } from "@shared/login/types";
import { findScreen } from "./findScreen";

const user = signal<Account["account"]>({ name: "", email: "", initials: "" });
// Where the site's address (/) goes once the session is known: Vender with one (RF-US-07), Ingreso without.
const entry = signal<"sell" | "login" | undefined>(undefined);
const LOGIN = `${import.meta.env.BASE_URL}login`;

// Out: no session. The sample phone of the computer's Ingreso is the app in a frame: it stays where it is.
const isOut = (error: unknown): boolean =>
  error instanceof HttpError && error.kind === "sessionExpired" && window.self === window.top;

const load = async (): Promise<void> => {
  try {
    user.value = (await getAccount()).account;
    entry.value = "sell";
  } catch (error) {
    entry.value = isOut(error) ? "login" : "sell";
    // A screen without a session (Ingreso, Privacidad: RF-US-13) stays where it is.
    if (isOut(error) && !findScreen(location.pathname)?.isFrameless) location.replace(LOGIN);
  }
};

// «Salir»: the session ends on the server too; without connection, the screen leaves all the same.
const signOut = (): void => void deleteSession().catch(() => undefined);

export const session = {
  // Read in a render, it redraws once the user arrives.
  get user(): Account["account"] {
    return user.value;
  },
  // Read in a render, it redraws once the session is known.
  get entry(): "sell" | "login" | undefined {
    return entry.value;
  },
  load,
  signOut,
};
