export type PaletteId = "lavender" | "clay" | "steel" | "forest";

export interface Palette {
  id: PaletteId;
  name: string;
}

// Lavender is the base palette (tokens.css and dark.css); the others override only colors.
export const palettes: Palette[] = [
  { id: "lavender", name: "Lavanda" },
  { id: "clay", name: "Arcilla" },
  { id: "steel", name: "Acero" },
  { id: "forest", name: "Bosque" },
];
