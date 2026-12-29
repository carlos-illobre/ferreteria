// CU-03 CU-25 RF-AN-02 RF-SC-16: the server did not resolve an anomaly because it is no longer as the person saw it: another
// reason came up, or somebody resolved it. Trying again would never work: the list loads as it is now, a message says it,
// and nothing is left to retry.
import { HttpError } from "@lib/http/HttpError";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";

const texts: Record<string, string> = {
  sale_still_stopped: "No se registró: hay otro motivo para revisar",
  anomaly_not_open: "Otra persona ya la había revisado",
};

const textOf = (error: unknown): string | undefined =>
  error instanceof HttpError && error.code !== null ? texts[error.code] : undefined;

// failedText: the notice of an earlier try, if there is one, goes.
export const changedMeanwhile =
  ({ reload }: { reload: () => Promise<void> }, failedText: string) =>
  async (error: unknown): Promise<void> => {
    const text = textOf(error);
    if (!text) throw error;
    toastList.value = toastList.value.filter((toast) => toast.text !== failedText);
    showToast({ text, icon: "info" });
    // What it shows and counts is the server's of now: there is nothing to put back.
    await reload();
  };
