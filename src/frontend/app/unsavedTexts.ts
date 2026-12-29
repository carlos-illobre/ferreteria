// S11 NEW-7 NEW-20: what the window at «Salir» says: what each thing not saved was, what is known of it, and that leaving
// loses it. Three cases never mixed: it was not saved; nobody knows; it still waits for the server.
import type { Unsaved } from "@modules/ui-kit/client/ui/Toast/waitingSends";

// «No se pudo guardar el cobro de $ 12.500» → «Guardar el cobro de $ 12.500»: what was being done, whatever came of it.
export const nameOf = ({ text }: Pick<Unsaved, "text">): string => {
  const action = text.replace(/^No se pud(o|ieron) /, "").replace(/\.$/, "");
  return action.charAt(0).toUpperCase() + action.slice(1);
};

const lookFirst = ({ kind }: Unsaved): string =>
  kind === "sale"
    ? "Fijate en Ventas del día antes de cobrar de nuevo."
    : "Fijate antes de hacerlo de nuevo.";

export const stateText = (item: Unsaved, isRetried: boolean): string => {
  if (item.state === "waiting") return "Esperando la respuesta del servidor…";
  if (item.state === "unsure") return `No sabemos si se guardó. ${lookFirst(item)}`;
  return isRetried ? "Sigue sin guardarse." : "No se guardó.";
};

// The notice of one that may have been done says the same, wherever the person is; of what is not saving (voiding a sale,
// starting a copy), whether it was done.
export const unsureText = (failed: Pick<Unsaved, "text" | "kind">): string => {
  const isSaving = /^No se pud(o|ieron) guardar /.test(failed.text);
  const state = isSaving
    ? stateText({ ...failed, id: "", state: "unsure" }, false)
    : "No sabemos si se hizo. Fijate antes de hacerlo de nuevo.";
  return `${nameOf(failed)}. ${state}`;
};

export const lostText = (items: Unsaved[], canLoadPaper: boolean): string => {
  const isSale = items.some(({ kind }) => kind === "sale");
  const paper = " Una venta la podés cargar después en «Cargar ventas en papel».";
  return `Si salís igual, lo que no se guardó se pierde.${isSale && canLoadPaper ? paper : ""}`;
};
