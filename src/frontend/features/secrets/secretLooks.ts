// RF-CF-16: how the secrets screen names each secret, in plain words: what it lets the app do, and why its test
// refused one (ADR-0049 §3.5).
import type { IconName } from "@modules/ui-kit/client/ui/index";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { SecretRefusal } from "@shared/secrets/types";

export interface SecretLook {
  name: string;
  // What it is for, in one line.
  use: string;
  // The object in «Cargar la …», «Borrar la …».
  what: string;
  icon: IconName;
  // What stops working without it.
  without: string;
  // Why it was not kept, said under the field: each refusal its test may give.
  refusals: Partial<Record<SecretRefusal, string>>;
}

export const secretLooks: Record<SecretId, SecretLook> = {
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
  geminiKey: {
    name: "Lectura de fotos",
    use: "La clave de Google con la que la aplicación lee las fotos de remitos, facturas, hojas del cuaderno y comprobantes.",
    what: "clave de Google",
    icon: "scan-text",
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
      needsModel: "Primero hay que elegir el modelo, en esta misma pantalla. No se guardó.",
    },
  },
};
