// RF-EM-05 RF-EM-06 RF-GE-02 ADR-0028 §6: something said about a report, sent once however many times it is tried, from
// «Reintentar» or from its button again, while it says the same and is not known to be saved. What was written stays where it
// was until it is.
import { HttpError } from "@lib/http/HttpError";
import { countSaving } from "@modules/ui-kit/client/ui/Toast/countSaving";
import { sameKey } from "@modules/ui-kit/client/ui/Toast/sameKey";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import { replaceById } from "@shared/arrays/replaceById";
import type { Report } from "@shared/feedback/types";
import type { Feedback, Sending } from "./createFeedback";

export interface Sent {
  // What it is («comment r1»), and what it says: with other words it is another action.
  what: string;
  content: string;
  send: (key: string) => Promise<Report>;
  onSaved: () => void;
  // What the notice says when it could not be saved, and once it was.
  text: string;
  retriedText: string;
  // A refusal its own screen explains; whether it was one.
  onRefused?: (code: string) => Promise<boolean>;
}

export const putReport = (store: Feedback, report: Report): void => {
  store.items.value = replaceById(store.items.value, report.id, report);
};

// Trying again would not solve them.
const refusals: Record<string, string> = {
  too_many_comments: "Este reporte ya tiene todos los comentarios que entran",
  comment_not_found: "Ese comentario ya no está",
};

const noOwn = async (): Promise<boolean> => false;

const isRefused = async (error: unknown, { onRefused = noOwn }: Sent): Promise<boolean> => {
  const code = error instanceof HttpError ? String(error.code) : "";
  const text = refusals[code];
  if (text === undefined) return onRefused(code);
  showToast({ text });
  return true;
};

// The same one as before, if it says the same; its old notice goes: this try says how it ends.
const sendingOf = ({ sends }: Feedback, { what, content, send }: Sent): Sending => {
  const before = sends.get(what);
  before?.closeNotice?.();
  const sending = before?.content === content ? before : { content, send: sameKey(send) };
  sends.set(what, sending);
  return sending;
};

export const sendOnce = async (store: Feedback, sent: Sent): Promise<boolean> => {
  const { text, retriedText } = sent;
  const sending = sendingOf(store, sent);
  let failure: unknown;
  const attempt = async (): Promise<boolean> => {
    try {
      putReport(store, await sending.send());
    } catch (error) {
      failure = error;
      return false;
    }
    store.sends.delete(sent.what);
    sent.onSaved();
    return true;
  };
  if (await countSaving({ text, kind: undefined }, attempt())) return true;
  if (await isRefused(failure, sent)) return false;
  sending.closeNotice = showFailure({
    ...{ text, retriedText, isClosable: true },
    isUnsure: () => toastSettings.reachOf(failure) === "unknown",
    onRetry: async () => {
      const isSaved = await attempt();
      if (!isSaved) await isRefused(failure, sent);
      return isSaved;
    },
  });
  return false;
};
