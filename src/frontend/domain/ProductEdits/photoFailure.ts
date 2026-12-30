// RF-GE-02 RF-IN-11: why a photo was not saved, in the notice's words, when it is known; null when it is not.
import { HttpError } from "@lib/http/HttpError";

const byStatus: Record<number, string> = {
  0: "no hay conexión",
  403: "no tenés permiso para cambiar productos",
  404: "ese producto ya no está",
  413: "la foto pesa demasiado",
  415: "el sistema no acepta ese tipo de imagen",
  426: "hay una versión nueva de Ferrebress: actualizá la página",
  502: "el sistema se está reiniciando",
  503: "el sistema se está reiniciando",
  504: "el sistema tarda en contestar",
};

export const photoFailure = (error: unknown): string | null =>
  error instanceof HttpError ? (byStatus[error.status] ?? null) : null;
