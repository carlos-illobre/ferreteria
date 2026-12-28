// RF-TE-20 to RF-TE-28, ADR-0058 §3: the host's table of shortcuts and what each person changed of it.
export interface ShortcutAction {
  // "sell.charge": its button has data-shortcut="sell.charge".
  id: string;
  // What the list says.
  name: string;
  // "Alt+P"; null: no key.
  keys: string | null;
  // Its button is looked for in the row.
  isOfRow?: boolean;
  // Done on one row after another, on purpose (taking lines out): only a double tap is one too many (RF-TE-13).
  isInARow?: boolean;
  // Neither undo nor confirmation: the cursor goes to the button, Enter does it (RF-TE-24).
  isToButton?: boolean;
  // Pressed twice by mistake it breaks nothing (undo, going to a tab): it never waits (RF-TE-13).
  isHarmless?: boolean;
  // Only what has no button.
  run?: () => void;
}

// A screen, or appPlace: everywhere.
export interface ShortcutPlace {
  id: string;
  name: string;
  actions: ShortcutAction[];
}

export const appPlace = "app";

// Only what the person changed.
export interface Choice {
  action: string;
  keys: string | null;
}
