// RF-RS-60 RF-RS-63 RF-GE-05: saves something of the section and shows how it is now. What the server refuses is said, since trying
// again would not change it; any other failure stays with «Reintentar», the same
// action for the server (save is given its key).
import type { HttpError } from "@lib/http/HttpError";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";

export interface PayrollSaving {
  // What the notice says if it could not be saved, and once it was.
  failed: string;
  saved: string;
  reload: () => void;
}

const refusals = new Map([
  ["payslip_changed", "Otra persona lo cambió recién. Así quedó."],
  ["payslip_pending", "Primero hay que confirmar lo demás que decide ese importe."],
  ["payslip_tax_id_taken", "Ya hay otro con ese número."],
  ["payslip_month_issued", "Ese mes ya tiene un recibo emitido."],
  ["payslip_logo_refused", "Ese logo no se puede usar. Probá con otra imagen."],
]);
const refusalOf = (error: unknown): string | undefined =>
  refusals.get(String((error as Partial<HttpError>).code));

export const savePayroll = (
  save: (key: string) => Promise<unknown>,
  { failed, saved, reload }: PayrollSaving,
): Promise<void> => {
  const attempt = async (key: string): Promise<void> => {
    const refusal = await save(key).then(
      () => null,
      (error: unknown) => {
        const said = refusalOf(error);
        if (said === undefined) throw error;
        return said;
      },
    );
    showToast({ text: refusal ?? saved, isOk: refusal === null });
    reload();
  };
  return saveOrRetry(attempt, { text: failed, retriedText: saved });
};
