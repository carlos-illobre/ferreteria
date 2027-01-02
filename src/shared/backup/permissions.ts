// The permissions of Copias de seguridad (CU-20, RF-CF-30, RF-US-15, ADR-0048 §16, permisos.md): seeing them, and apart
// each thing that can be done, which asks to confirm who acts first (RF-US-29). They come only with the SuperAdministrador;
// giving somebody one of those that may be given asks for the same proof (provenGiving).
import type { PermissionDeclaration } from "@modules/access/shared/types";

const common = { group: "Copias de seguridad", provenGiving: true } as const;
const action = { ...common, needs: ["backups.view"], confirm: true } as const;

export const permissions: PermissionDeclaration[] = [
  {
    ...common,
    id: "backups.view",
    name: "Ver las copias",
    explanation:
      "Ver cómo andan las copias de seguridad: la última y la próxima, las que se guardan, las operaciones, sus avisos y sus anomalías.",
    needs: [],
  },
  {
    ...action,
    id: "backups.copy",
    name: "Hacer una copia",
    explanation: "Hacer una copia de seguridad en el momento.",
  },
  {
    ...action,
    id: "backups.settings",
    name: "Ajustes de las copias",
    explanation:
      "Cambiar cada cuánto se copia, qué se copia, cuántas copias se guardan, la prueba de restauración y cuándo avisa, y marcar revisadas las anomalías de las copias.",
  },
  // Whoever connects a Drive decides who gets every datum of the business: it belongs to no other role (RF-CF-08).
  {
    id: "backups.drives",
    group: common.group,
    name: "Conectar Google Drive",
    explanation: "Conectar y desconectar el Google Drive donde se guardan las copias.",
    needs: [],
    exclusive: true,
    confirm: true,
  },
  // RF-CF-33: it changes every datum for everybody: only the SuperAdministrador, and it cannot be given.
  {
    id: "backups.restore",
    group: common.group,
    name: "Recuperar una copia",
    explanation: "Volver todo el sistema a como estaba en una copia de seguridad, y deshacerlo.",
    needs: [],
    exclusive: true,
    confirm: true,
  },
];
