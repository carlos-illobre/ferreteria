// RF-RS-70 RF-RS-72: what the page says when something did not work, and what to do: in words that tell nothing of the receipt, nor whether there is one.
import { HttpError } from "@lib/http/HttpError";
import { isCeremonyCancelled } from "@modules/signin/client/passkeyCeremony";

export type PageStep = "read" | "link" | "open";

const sayAgain = "Si es ese, el enlace ya no sirve: pedile a tu empleador que te lo mande de nuevo.";
const codeGone = "Ese código ya no sirve. Pedí en el local que te muestren otro.";

const refused: Record<PageStep, string> = {
  read: codeGone,
  link: codeGone,
  open: `No se pudo abrir. Tiene que ser desde el celular que vinculaste en el local. ${sayAgain}`,
};
const cancelled: Record<PageStep, string> = {
  read: codeGone,
  link: "No se llegó a poner la huella. Pedí en el local que te muestren otro código.",
  open: `No se llegó a poner la huella. Probá otra vez, desde el celular que vinculaste en el local. ${sayAgain}`,
};

const said: Record<string, string> = {
  phone_not_linked: "No se pudo vincular. Pedí en el local que te muestren otro código.",
  payslip_too_many_phones: "Ya tenés dos celulares vinculados. Pedí en el local que desvinculen uno.",
};

const httpText = ({ kind, status, code }: HttpError, step: PageStep): string => {
  if (kind === "offline") return "No hay conexión. Fijate que tengas internet y probá otra vez.";
  if (status === 429) return "Se probó muchas veces. Esperá 15 minutos y probá otra vez.";
  if (status >= 500) return "Algo falló de nuestro lado. Probá otra vez en un rato.";
  return said[String(code)] ?? refused[step];
};

const isAlready = (error: unknown): boolean => error instanceof Error && error.name === "InvalidStateError";

export const pageFailure = (error: unknown, step: PageStep): string => {
  if (error instanceof HttpError) return httpText(error, step);
  if (isAlready(error)) return "Este celular ya está vinculado. No hace falta que hagas nada más.";
  if (isCeremonyCancelled(error)) return cancelled[step];
  return "Este navegador no puede pedir la huella. Abrí el enlace con Chrome o, en un iPhone, con Safari.";
};
