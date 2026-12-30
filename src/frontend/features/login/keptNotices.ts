// RNF-29 (S11 NEW-22): the notices of coming in and leaving go on over the page that loads again (openFresh). Only their
// names are kept, in this tab: text left there by anyone else is never shown.
import type { ToastItem } from "@modules/ui-kit/client/ui/Toast/toastList";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";

const KEY = "ferrebress-notices";

export const entryNotices = {
  left: { text: "Saliste de Ferrebress", icon: "log-out" },
  byPhone: { text: "Listo: entraste con la huella del celular", isOk: true, icon: "fingerprint" },
  computerIn: { text: "Listo: la compu ya entró", isOk: true, icon: "monitor-smartphone" },
  phoneIn: { text: "Listo: entraste en este celular", isOk: true, icon: "monitor-smartphone" },
  registered: { text: "Huella registrada", isOk: true, icon: "fingerprint" },
  again: { text: "Listo: entraste de nuevo", isOk: true, icon: "fingerprint" },
} as const satisfies Record<string, Omit<ToastItem, "id">>;

const names = Object.keys(entryNotices) as (keyof typeof entryNotices)[];

const read = (): string[] => (sessionValue.read(KEY) ?? "").split(" ");
const forget = (): void => sessionValue.write(KEY, null);

export const keptNotices = {
  // The ones on screen now, with those kept a moment ago, which may have gone meanwhile.
  keep: (): void => {
    const shown = new Set(toastList.value.map(({ text }) => text));
    const isKept = (name: (typeof names)[number]): boolean =>
      shown.has(entryNotices[name].text) || read().includes(name);
    sessionValue.write(KEY, names.filter(isKept).join(" "));
  },
  forget,
  // On the page that opened: once.
  show: (): void => {
    const kept = read();
    forget();
    for (const name of names) if (kept.includes(name)) showToast(entryNotices[name]);
  },
};
