// RF-GE-02 RF-IN-11: why a photo was not saved and what to do, in the notice's words, when it is known; null when it is not.
import { HttpError } from "@lib/http/HttpError";

const restarting = "el sistema se está reiniciando. Probá de nuevo en un minuto.";

const byStatus: Record<number, string> = {
  0: "no hay conexión. Cuando vuelva, tocá «Reintentar».",
  403: "no tenés permiso para cambiar productos. Pedíselo a quien administra Ferrebress.",
  404: "ese producto ya no está. Actualizá la página.",
  413: "la foto pesa demasiado. Probá con una más chica.",
  415: "el sistema no acepta ese tipo de imagen. Probá con una JPG o PNG.",
  426: "hay una versión nueva de Ferrebress. Actualizá la página.",
  502: restarting,
  503: restarting,
  504: "el sistema tarda en contestar. Probá de nuevo en un minuto.",
};

export const photoFailure = (error: unknown): string | null =>
  error instanceof HttpError ? (byStatus[error.status] ?? null) : null;
