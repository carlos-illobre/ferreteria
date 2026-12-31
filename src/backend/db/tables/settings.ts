// Tables of Configuración (CU-02, RF-CF-01, ADR-0031 §7): each user's preferences and
// shortcuts, the same on every device, whether they sell without internet and whether they confirm before charging.
export interface SettingsTables {
  user_preference: {
    user_id: string;
    is_motion_on: 0 | 1;
    // The palettes and modes of the frontend theme (ui-kit/client/theme).
    palette: "lavender" | "clay" | "steel" | "forest";
    // null: each device follows its system (the user never tapped the sun and moon).
    color_mode: "light" | "dark" | null;
    // RF-CF-28; null: never chosen, so the ordinary size.
    is_large_text: 0 | 1 | null;
    updated_at: string;
  };
  // RF-TE-26, ADR-0058 §5: one row per key the person changed; without it, the factory's.
  user_shortcut: {
    user_id: string;
    // «sell.charge»: the id of an action of the screens' table, which the server does not know.
    action: string;
    // null: the person left it without a key.
    keys: string | null;
    updated_at: string;
  };
  // RF-SC-02: whether the user goes on selling without internet on their computers; without a row, they do.
  user_offline: { user_id: string; is_on_computer: 0 | 1; updated_at: string };
  // RF-VE-15: whether the user confirms before charging a sale; without a row, they do.
  user_charge_ask: { user_id: string; is_on: 0 | 1; updated_at: string };
}
