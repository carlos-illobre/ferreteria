// Tables of Configuración (CU-02, RF-CF-01, ADR-0031 §7): each user's preferences, the same on every device.
export interface SettingsTables {
  user_preference: {
    user_id: string;
    is_motion_on: 0 | 1;
    // The palettes and modes of the frontend theme (ui-kit/client/theme).
    palette: "lavender" | "clay" | "steel" | "forest";
    // null: each device follows its system (the user never tapped the sun and moon).
    color_mode: "light" | "dark" | null;
    updated_at: string;
  };
}
