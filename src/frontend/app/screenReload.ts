// RF-US-24: what the screen shows changed away from it (another account came in, or its permissions changed):
// raising it opens the screen again, so it loads what is true now (App keys the router with it).
import { signal } from "@preact/signals";

export const screenReload = signal(0);
