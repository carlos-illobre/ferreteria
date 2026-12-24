// RF-CF-16: how the secrets screen names each secret, in plain words: what it lets the app do.
import type { IconName } from "@modules/ui-kit/client/ui/index";
import type { SecretId } from "./secretTypes";

export interface SecretLook {
  name: string;
  // What it is for, in one line.
  use: string;
  // The object in «Cargar la …», «Borrar la …».
  what: string;
  icon: IconName;
  // What stops working without it.
  without: string;
}

export const secretLooks: Record<SecretId, SecretLook> = {
  githubIssuesToken: {
    name: "Pedidos de lectores",
    use: "La clave de GitHub con la que la aplicación anota los pedidos de lector de planillas nuevas.",
    what: "clave de GitHub",
    icon: "file-spreadsheet",
    without: "Sin ella no se pueden pedir lectores para planillas nuevas.",
  },
  aiKey: {
    name: "Lectura de fotos",
    use: "La clave del servicio de inteligencia artificial que lee las fotos de remitos y facturas.",
    what: "clave de lectura de fotos",
    icon: "scan-text",
    without: "Sin ella las fotos de remitos y facturas quedan sin leer.",
  },
};
