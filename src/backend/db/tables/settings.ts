// Tables of Configuración (CU-02, RF-CF-01, ADR-0031 §7): each user's preferences, the same on every device.
export interface SettingsTables {
  user_preference: {
    user_id: string;
    is_motion_on: 0 | 1;
    // The palettes and modes of the frontend theme (lib/theme).
    palette: "lavender" | "clay" | "steel" | "forest";
    color_mode: "light" | "dark";
    updated_at: string;
  };
}
