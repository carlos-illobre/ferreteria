// RF-RS-60 RF-RS-63 RF-GE-05: saves something of the section and shows how it is now. What the server refuses is said, since trying
// again would not change it; any other failure stays with «Reintentar», the same
// action for the server (save is given its key).
import type { HttpError } from "@lib/http/HttpError";
import { monthName } from "@modules/payslip/shared/monthName";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";

export interface PayrollSaving {
  // What the notice says if it could not be saved, and once it was; null, it is seen on the screen.
  failed: string;
  saved: string | null;
  // What «Reintentar» says when it is done, if nothing is said the first time.
  retried?: string;
  reload: () => void;
}

// What to do with a month that is closed, by the last one issued (RF-RS-12, RF-RS-31).
const closedText = (message: string): string => {
  const month = /\d{4}-\d{2}/.exec(message)?.[0];
  const name = month ? monthName(month) : "ese mes";
  return `Ya está emitido el recibo de ${name}. Primero anulá el de ${name}, o corregí el renglón en el que sigue.`;
};

const refusals = new Map([
  ["payslip_changed", "Otra persona lo cambió recién. Así quedó."],
  ["payslip_pending", "Primero hay que completar o confirmar lo que falta."],
  ["payslip_tax_id_taken", "Ya hay otro con ese número."],
  ["payslip_first_month_fixed", "Ya tiene recibos emitidos: su primer mes no cambia."],
  ["payslip_wrong_step", "Alguien ya lo pasó a otro estado. Así quedó."],
  ["payslip_outdated", "Los datos cambiaron después de calcularlo: hay que calcularlo de nuevo."],
  ["payslip_impossible", "Eso no puede ser en ese mes."],
  ["payslip_net_below_zero", "Los descuentos son más que lo que cobra."],
  ["payslip_month_out", "De ese mes no se hacen recibos acá."],
  ["payslip_day_out", "Esa fecha no puede ser."],
  ["payslip_not_found", "Ya no está."],
  ["payslip_no_phone", "Primero hay que vincular su celular. Mientras tanto, imprimilo o descargalo."],
  ["payslip_too_many_phones", "Ya tiene dos celulares vinculados. Desvinculá uno."],
  ["mail_not_connected", "El correo no está conectado. Imprimilo o descargalo."],
  ["mail_day_limit", "Hoy ya no se pueden mandar más correos. Imprimilo o descargalo."],
  ["mail_bad_address", "A ese correo no se puede mandar. Corregilo en los datos del empleado."],
  ["payslip_logo_refused", "Ese logo no se puede usar. Probá con otra imagen."],
]);
const refusalOf = (error: unknown): string | undefined => {
  const { code, message } = error as Partial<HttpError>;
  return code === "payslip_month_issued" ? closedText(String(message)) : refusals.get(String(code));
};

// One try: what is refused is said and done with; any other failure is the caller's to offer again. refused: it was not taken.
export const payrollAttempt =
  (
    save: (key: string) => Promise<unknown>,
    { saved, reload, refused }: Pick<PayrollSaving, "saved" | "reload"> & { refused?: () => void },
  ) =>
  async (key: string): Promise<void> => {
    const refusal = await save(key).then(
      () => null,
      (error: unknown) => {
        const said = refusalOf(error);
        if (said === undefined) throw error;
        return said;
      },
    );
    const text = refusal ?? saved;
    if (text !== null) showToast({ text, isOk: refusal === null });
    if (refusal !== null) refused?.();
    reload();
  };

export const savePayroll = (
  save: (key: string) => Promise<unknown>,
  { failed, saved, retried = "Se guardó", reload }: PayrollSaving,
): Promise<void> =>
  saveOrRetry(payrollAttempt(save, { saved, reload }), { text: failed, retriedText: saved ?? retried });
