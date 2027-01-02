// RF-TE-20, RF-TE-21, RF-TE-24 (ADR-0058 §3): the part of keyTable of the tabs of Administración.
import { type KeyPlace, keyPlace } from "./keyPlace";

export const administrationKeys: KeyPlace[] = [
  keyPlace("admin", "Parámetros", [
    { id: "admin.save", name: "Guardar cambios", keys: "Alt+P", needs: ["params.business", "params.edit"] },
    {
      ...{ id: "admin.discard", name: "Descartar los cambios", keys: "Alt+X" },
      ...{ isToButton: true, needs: ["params.business", "params.edit"] },
    },
  ]),
  keyPlace("roles", "Roles", [
    {
      id: "roles.save",
      name: "Guardar cambios",
      keys: "Alt+P",
      isToButton: true,
      needs: ["roles.manage", "fixed.editAdmin"],
    },
    { id: "roles.new", name: "Nuevo rol", keys: "Alt+N", needs: ["roles.manage"] },
    { id: "roles.delete", name: "Borrar el rol", keys: "Alt+X", needs: ["roles.manage"] },
    {
      id: "roles.discard",
      name: "Descartar los cambios",
      keys: null,
      isToButton: true,
      needs: ["roles.manage", "fixed.editAdmin"],
    },
  ]),
  keyPlace("backups", "Copias de seguridad", [
    { id: "backups.now", name: "Hacer una copia ahora", keys: "Alt+P", needs: ["backups.copy"] },
    { id: "backups.settings", name: "Ajustes de las copias", keys: "Alt+A", needs: ["backups.settings"] },
    { id: "backups.connect", name: "Conectar Google Drive", keys: "Alt+C", needs: ["backups.drives"] },
    {
      id: "backups.discard",
      name: "Descartar los cambios de los ajustes",
      keys: null,
      isToButton: true,
      needs: ["backups.settings"],
    },
  ]),
];
