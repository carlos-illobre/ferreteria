// RF-US-29: what the screen shows changed away from it (a change of power made again after coming back from Google):
// raising it opens the screen again, so it loads what is true now (App keys the router with it).
import { signal } from "@preact/signals";

export const screenReload = signal(0);
