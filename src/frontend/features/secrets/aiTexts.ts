// RF-CF-29, ADR-0034 §1: the figures of the reading of photos and a model's price, in words.
import { countText } from "@modules/es-ar/shared/countText";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import type { AiHour, AiPeriod, ReadingFailure } from "@shared/reading/aiFigures";
import { enoughAttempts } from "@shared/reading/aiFigures";
import { aiProviderOf, type AiModelId } from "@shared/reading/aiModels";
import { aiPriceOn } from "@shared/reading/aiPrice";
import { shopTime } from "@shared/shopHours/shopTime";

export const failureNames: Record<ReadingFailure, string> = {
  saturated: "El servicio estaba saturado",
  planLimit: "Se llegó al límite de la cuenta",
  timeout: "No contestó en 30 segundos",
  unreadable: "Contestó algo que no sirve",
  error: "Otra falla",
};

// Whole percentages, but never 0 % when some failed nor 100 % when some did not.
export const failedShare = ({ attempts, failed }: Pick<AiHour, "attempts" | "failed">): number => {
  if (failed === 0) return 0;
  if (failed === attempts) return 100;
  return Math.min(99, Math.max(1, Math.round((100 * failed) / attempts)));
};

export const failedText = ({ attempts, failed }: AiPeriod): string =>
  attempts === 0
    ? "Sin fotos"
    : `${failed === 1 ? "Falló" : "Fallaron"} ${failed} de ${countText(attempts, "intento")}`;

export const fewText = ({ attempts }: AiPeriod): string | null =>
  attempts >= enoughAttempts
    ? null
    : `Todavía son pocos intentos para decidir: ${attempts} en 30 días. Con menos de ${enoughAttempts}, unas pocas fallas cambian mucho el porcentaje.`;

// «ninguna quedó sin leer», «1 quedó sin leer», «3 quedaron sin leer».
const some = (count: number, [none, one, many]: [string, string, string]): string => {
  if (count === 0) return none;
  return count === 1 ? `1 ${one}` : `${count} ${many}`;
};

export const photosText = ({ photos, unread, retried }: AiPeriod): string => {
  const left = some(unread, ["ninguna quedó sin leer", "quedó sin leer", "quedaron sin leer"]);
  const again =
    retried === 0 ? "nadie tuvo que probar de nuevo" : `en ${retried} una persona tuvo que probar de nuevo`;
  return `De ${countText(photos, "foto")}, ${left}, y ${again}.`;
};

export const correctedText = ({ saved, corrected }: AiPeriod): string => {
  if (saved === 0) return "Todavía no se guardó ninguna lectura.";
  const byHand = some(corrected, ["ninguna se corrigió", "se corrigió", "se corrigieron"]);
  return `De ${countText(saved, "lectura guardada", { many: "lecturas guardadas" })}, ${byHand} a mano.`;
};

export const hourText = ({ attempts, failed }: AiHour): string =>
  attempts === 0 ? "Sin fotos" : `${failedShare({ attempts, failed })} % · ${failed} de ${attempts}`;

const dollars = (value: number): string =>
  `US$ ${formatDecimal(Number(value.toFixed(2))).replace(/,(\d)$/, ",$10")}`;

// What the provider charges a paid account, by tokens: pieces of words, or of a photo.
export const aiPriceText = (model: AiModelId, now: Date): string => {
  const { input, output } = aiPriceOn(model, shopTime.dayOf(now));
  return `${aiProviderOf(model).name} cobra ${dollars(input)} por millón de tokens que lee y ${dollars(output)} por millón que contesta. El tope de gasto del mes está en Parámetros.`;
};
