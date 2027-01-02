// RF-CF-16: how the secrets screen names each secret, in plain words: what it lets the app do, and why its test
// refused one (ADR-0049 §3.5).
import type { IconName } from "@modules/ui-kit/client/ui/index";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { SecretRefusal } from "@shared/secrets/types";

export interface SecretLook {
  name: string;
  // What it is for, in one line; none when its name says it.
  use?: string;
  // The object in «Cargar la …», «Borrar la …».
  what: string;
  icon: IconName;
  // What stops working without it.
  without: string;
  // Why it was not kept, said under the field: each refusal its test may give.
  refusals: Partial<Record<SecretRefusal, string>>;
}

const waiting = "Sin ella las planillas con un formato nuevo quedan esperando.";

const looks: Record<Exclude<SecretId, "recipeGeminiKey" | "recipeClaudeKey">, SecretLook> = {
  githubIssuesToken: {
    name: "Pedidos de lectores",
    use: "La clave de GitHub con la que la aplicación anota los pedidos de lector de planillas nuevas.",
    what: "clave de GitHub",
    icon: "file-spreadsheet",
    without: "Sin ella no se pueden pedir lectores para planillas nuevas.",
    refusals: {
      rejected: "GitHub no aceptó esta clave: está vencida o mal copiada. No se guardó.",
      wrongKind:
        "Esta clave de GitHub es de las clásicas, que abren todos tus proyectos. Hace falta una «fine-grained», solo para el proyecto de los pedidos (empieza con github_pat_). No se guardó.",
      noAccess:
        "Esta clave no puede anotar pedidos en el proyecto de GitHub de los pedidos: le falta ese permiso. No se guardó.",
      unproven:
        "No pudimos comprobar si esta clave puede anotar pedidos. Fijate que el proyecto de GitHub de los pedidos tenga al menos una etiqueta («label») y probá de nuevo. No se guardó.",
      unreachable: "No pudimos hablar con GitHub para probarla. No se guardó: probá de nuevo en un rato.",
      needsRepo:
        "Primero hay que cargar el proyecto de GitHub de los pedidos, en esta misma pantalla. No se guardó.",
    },
  },
  photoGeminiKey: {
    name: "La clave de Google",
    what: "clave de Google",
    icon: "key-round",
    without: "Sin ella las fotos no se leen: los datos se cargan a mano.",
    refusals: {
      rejected: "Google no aceptó esta clave: está mal copiada o ya no existe. No se guardó.",
      notYet:
        "Google todavía no reconoce esta clave. Si la acabás de crear, puede tardar un minuto: esperá y probá de nuevo. Si sigue igual, copiala otra vez. No se guardó.",
      noAccess:
        "Google no deja usar este modelo con esta clave. Fijate en Google AI Studio si la cuenta o el proyecto tienen un aviso. No se guardó.",
      noModel: "Google ya no ofrece este modelo. Elegí otro. No se guardó.",
      limited:
        "Google aceptó la clave, pero la cuenta está en su límite y no se pudo probar el modelo. Probá de nuevo en un rato. No se guardó.",
      unreachable:
        "Google no contestó la prueba: puede estar saturado o cortado. Probá de nuevo en un rato. No se guardó.",
    },
  },
  photoClaudeKey: {
    name: "La clave de Anthropic",
    what: "clave de Anthropic",
    icon: "key-round",
    without: "Sin ella las fotos no se leen: los datos se cargan a mano.",
    refusals: {
      rejected: "Anthropic no aceptó esta clave: está mal copiada, vencida o desactivada. No se guardó.",
      noAccess:
        "Anthropic no dejó probar el modelo con esta clave. Fijate que la cuenta tenga crédito y que la clave sea de un solo espacio de trabajo («Scope»). No se guardó.",
      noModel: "Anthropic no ofrece este modelo a esta cuenta. Elegí otro. No se guardó.",
      limited:
        "Anthropic aceptó la clave, pero la cuenta llegó a su límite y no se pudo probar el modelo. Probá de nuevo en un rato. No se guardó.",
      unreachable:
        "Anthropic no contestó la prueba: puede estar saturado o cortado. Probá de nuevo en un rato. No se guardó.",
    },
  },
};

// ADR-0067 §9: each task has its own key; what its provider may say of it is the same.
export const secretLooks: Record<SecretId, SecretLook> = {
  ...looks,
  recipeClaudeKey: { ...looks.photoClaudeKey, without: waiting },
  recipeGeminiKey: { ...looks.photoGeminiKey, without: waiting },
};
