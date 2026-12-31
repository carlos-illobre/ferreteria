// RF-GE-02, RF-GE-05: a change already on screen is saved; if that fails, the notice stays until «Reintentar»
// saves it, and what is on screen is not lost. RF-US-29: if the person chose not to confirm who acts, nothing
// failed: no notice, and the screen goes back to how it was (`revert`). The host says which failure that is
// (toastSettings.isCancelled, ADR-0055 §2).
import { countSaving } from "./countSaving";
import { sameKey } from "./sameKey";
import { showFailure } from "./showFailure";
import { toastSettings } from "./toastSettings";

export interface SaveOrRetryTexts {
  // What the notice says while it could not be saved, and once «Reintentar» saved it.
  text: string;
  retriedText: string;
  // Why it could not be saved, added to the text when it is known.
  why?: ((error: unknown) => string | null) | undefined;
  // What to do with a failure that trying again cannot solve; true: it was one, and no notice offers «Reintentar».
  settle?: ((error: unknown) => boolean) | undefined;
  // Whether the notice may be closed without saving.
  isClosable?: boolean;
  // Puts the screen back as it was before the change, without saving anything.
  revert?: () => void;
  // Where it was done, when it fails later than that (sendWithUndo; S5 UI-1).
  place?: string;
  // The host's word for what it is, and its name while it is saved, likewise.
  kind?: string | undefined;
  id?: string;
}

type Outcome = "saved" | "failed" | "cancelled" | "settled";

// One action, tried as many times as it takes. isUnsure: whether it may have been saved, as far as the last answer goes: a
// try that never left, or that found the server broken, says nothing of the one before (toastSettings.reachOf). error: why the last try failed.
interface Tries {
  go: () => Promise<Outcome>;
  isUnsure: () => boolean;
  error: () => unknown;
}

const triesOf = (save: () => Promise<unknown>, settle?: SaveOrRetryTexts["settle"]): Tries => {
  let isUnsure = false;
  let last: unknown;
  const hear = (reach: ReturnType<typeof toastSettings.reachOf>): void => {
    if (reach === "unknown" || reach === "refused") isUnsure = reach === "unknown";
  };
  const fail = (error: unknown): Outcome => {
    last = error;
    hear(toastSettings.reachOf(error));
    if (toastSettings.isCancelled(error)) return "cancelled";
    return settle?.(error) ? "settled" : "failed";
  };
  return { go: () => save().then(() => "saved" as const, fail), isUnsure: () => isUnsure, error: () => last };
};

const withReason = (text: string, reason: string | null | undefined): string =>
  reason ? `${text}: ${reason}` : text;

const saveOnce = async (
  save: (key: string) => Promise<unknown>,
  options: SaveOrRetryTexts,
): Promise<void> => {
  const { revert, why, settle, text, ...texts } = options;
  const { go, isUnsure, error } = triesOf(sameKey(save), settle);
  const outcome = await go();
  if (outcome === "cancelled") revert?.();
  if (outcome !== "failed") return;
  // «Reintentar» cancelled leaves the notice as it is.
  showFailure({
    ...texts,
    text: withReason(text, why?.(error())),
    isUnsure,
    onRetry: async () => (await go()) === "saved",
  });
};

// Nobody leaves while it is on its way (S11 S-2). save is given the key every try carries (sameKey).
export const saveOrRetry = (
  save: (key: string) => Promise<unknown>,
  { id, ...options }: SaveOrRetryTexts,
): Promise<void> => countSaving({ id, text: options.text, kind: options.kind }, saveOnce(save, options));
