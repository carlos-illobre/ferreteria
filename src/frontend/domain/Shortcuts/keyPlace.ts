// RF-TE-27, ADR-0058 §3: a place of Ferrebress's table of shortcuts: the module's, and what each action needs.
import type { PermissionId } from "@modules/access/shared/types";
import type { ShortcutAction } from "@modules/shortcuts/shared/types";

export interface KeyAction extends ShortcutAction {
  // RF-TE-27: any of these, besides what opens its screen; the same ones its button asks for (canDo).
  needs?: readonly PermissionId[];
}

export interface KeyPlace {
  id: string;
  name: string;
  actions: KeyAction[];
}

export const keyPlace = (id: string, name: string, actions: KeyAction[]): KeyPlace => ({ id, name, actions });
