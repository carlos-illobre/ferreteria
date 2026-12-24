// RNF-29 (S6 UI-2, UI-4): whose session this page has, as the server last said it (accountMark): null until it said
// so, and again from «Salir» or an account taken away. app/session.ts sets it; personValue reads it.
import { signal } from "@preact/signals";

export const whoIsIn = signal<string | null>(null);
