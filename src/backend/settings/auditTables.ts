// The tables Configuración's person changes by hand, for the audit (RF-AU-05, ADR-0050 §2): their own preferences and shortcuts;
// whom it touched is who acted, so no target.
import type { AuditTable } from "@backend/app/auditTables";
import { factoryKeys } from "@shared/settings/factoryKeys";

export const auditTables: Record<string, AuditTable> = {
  user_preference: {
    key: ["user_id"],
    names: {
      table: "Preferencias",
      fields: {
        user_id: "Persona",
        is_motion_on: "Movimiento",
        palette: "Colores",
        color_mode: "Modo",
        is_large_text: "Letra grande",
        updated_at: "Cambiadas",
      },
    },
    // S4 UI-18: its codes as the screen says them.
    values: {
      palette: { lavender: "Lavanda", clay: "Arcilla", steel: "Acero", forest: "Bosque" },
      color_mode: { light: "Claro", dark: "Oscuro" },
    },
    targetsOf: () => [],
    ignore: ["updated_at"],
    notPersonal: ["user_id", "is_motion_on", "palette", "color_mode", "is_large_text"],
  },
  user_offline: {
    key: ["user_id"],
    names: {
      table: "Sin internet",
      fields: { user_id: "Persona", is_on_computer: "Seguir vendiendo sin internet", updated_at: "Cambiado" },
    },
    targetsOf: () => [],
    ignore: ["updated_at"],
    notPersonal: ["user_id", "is_on_computer"],
  },
  user_charge_ask: {
    key: ["user_id"],
    names: {
      table: "Cobrar",
      fields: { user_id: "Persona", is_on: "Confirmar antes de cobrar", updated_at: "Cambiado" },
    },
    targetsOf: () => [],
    ignore: ["updated_at"],
    notPersonal: ["user_id", "is_on"],
  },
  user_shortcut: {
    key: ["user_id", "action"],
    names: {
      table: "Atajo de teclado",
      fields: { user_id: "Persona", action: "Acción", keys: "Tecla", updated_at: "Cambiado" },
    },
    targetsOf: () => [],
    ignore: ["updated_at"],
    notPersonal: ["user_id", "action", "keys"],
    // S11 SRV-1: one change per save, whatever keys it changes.
    asFields: { field: "action", value: "keys", absent: factoryKeys },
  },
};
