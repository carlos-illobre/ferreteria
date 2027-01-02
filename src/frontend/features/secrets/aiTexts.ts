// RF-CF-29, ADR-0034 §1: the figures of the reading of photos and a model's price, in words.
import { countText } from "@modules/es-ar/shared/countText";
import type { AiHour, AiPeriod, ReadingFailure } from "@shared/reading/aiFigures";
import { enoughAttempts } from "@shared/reading/aiFigures";
import { aiProviderOf, type AiModelId } from "@shared/reading/aiModels";
import { recipeModels, type RecipeModelId } from "@shared/reading/recipeModels";
import { aiCostUsdE6, mostRecipeTokens, mostTokens } from "@shared/reading/aiPrice";
import { shopTime } from "@shared/shopHours/shopTime";

export const failureNames: Record<ReadingFailure, string> = {
  saturated: "El servicio estaba saturado",
  planLimit: "Se llegó al límite de la cuenta",
  timeout: "No contestó en 30 segundos",
  cut: "Se cortó a la mitad",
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
  attempts >= enoughAttempts ? null : "Todavía son pocos intentos para decidir.";

// What happened to the photos and to what was read of them, a line each.
export const photoFacts = ({ photos, unread, retried, saved, corrected }: AiPeriod): string[] => [
  `Fotos sin leer: ${unread} de ${photos}`,
  `Fotos probadas de nuevo a mano: ${retried} de ${photos}`,
  ...(saved === 0 ? [] : [`Lecturas corregidas a mano: ${corrected} de ${saved}`]),
];

export const hourText = ({ attempts, failed }: AiHour): string =>
  attempts === 0 ? "Sin fotos" : `${failedShare({ attempts, failed })} % · ${failed} de ${attempts}`;

// Whole cents, never less than it.
const centsText = (usdE6: number): string => (Math.ceil(usdE6 / 10_000) / 100).toFixed(2).replace(".", ",");

// ADR-0034 §6: the most a photo may cost, in whole cents and never less than it. What is charged is by tokens, a word that
// says nothing to whoever chooses.
export const aiPriceText = (model: AiModelId, now: Date): string => {
  const isMaybeFree = aiProviderOf(model).free !== null;
  return `Cada foto cuesta hasta US$ ${centsText(aiCostUsdE6({ model, today: shopTime.dayOf(now) }, mostTokens))}${isMaybeFree ? ", si la cuenta es paga" : ""}.`;
};

// ADR-0067 §9: two readers at least, and each answer again if something is missing.
export const recipePriceText = (model: RecipeModelId, now: Date): string => {
  const most = aiCostUsdE6({ model, today: shopTime.dayOf(now) }, mostRecipeTokens);
  return `Solo se usa con un formato de planilla nuevo. Cada respuesta de ${recipeModels[model].name} cuesta hasta US$ ${centsText(most)}; un formato lleva dos o más.`;
};
