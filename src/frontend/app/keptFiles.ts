// RF-AN-05, ADR-0036 §6 (S11 NEW-21): the service worker found that a file of the app kept in this browser was not the
// published one, and did not use it: nothing is shown to the person, and Anomalías gets it as an error of the screen,
// once per page, with the files' names. It waits for who is signed in, as every report (screenErrors.ts), in this page or,
// if it closes before, in the next one: the names are kept on the device until the server took them.
import { effect, signal } from "@preact/signals";
import { isSessionSimulated } from "@features/login/api";
import { tell } from "@lib/http/tell";
import { localValue } from "@modules/ui-kit/client/storage/localValue";
import type { ScreenErrorReport } from "@modules/anomalies/shared/screenErrorSchema";
import { screenErrorPath } from "@shared/anomalies/screenErrorPath";
import { buildVersion } from "./buildVersion";
import { demoFrame } from "./demo/demoFrame";
import { findScreen } from "./findScreen";
import { session } from "./session";

// «assets/index-Ab12Cd34.js» → «index.js»: with its hash, the name would be hidden as a key (redactText).
const plainName = (file: string): string => file.replace(/^.*\//, "").replace(/-[\w-]{8}\./, ".");

const reportOf = (files: string[]): ScreenErrorReport => ({
  name: "ChangedFile",
  message: "The app's files kept in this browser were not the published ones; they were not used",
  screen: findScreen(location.pathname)?.path ?? "/",
  frames: files.map((file) => ({ file: "/sw.js", fn: plainName(file), line: 0, column: 0 })),
  version: buildVersion,
  cause: "error",
});

const KEY = "ferrebress-changed-files";
// What a report takes.
const MOST = 10;

// Whoever sits at the browser can write that list too (S11 C-1): only what looks like a file of the build is read, so no
// list makes the report too big for the server.
const untold = (): string[] =>
  (localValue.read(KEY)?.split("\n") ?? []).filter((name) => /^[\w./-]{1,80}$/.test(name)).slice(0, MOST);

// worker: navigator.serviceWorker, where the service worker's messages arrive.
export const watchKeptFiles = (worker: EventTarget): void => {
  if (isSessionSimulated || demoFrame.isOn) return;
  let isTold = false;
  const changed = signal(untold());
  worker.addEventListener("message", (event) => {
    const { changedFile } = (event as MessageEvent<{ changedFile: string }>).data;
    if (isTold) return;
    // The ones just found first: they are surely true.
    changed.value = [...new Set([changedFile, ...changed.value])].slice(0, MOST);
    localValue.write(KEY, changed.value.join("\n"));
  });
  effect(() => {
    if (isTold || !session.user.email || changed.value.length === 0) return;
    isTold = true;
    void tell(screenErrorPath, reportOf(changed.value)).then((isTaken) => {
      if (isTaken) localValue.write(KEY, null);
    });
  });
};
