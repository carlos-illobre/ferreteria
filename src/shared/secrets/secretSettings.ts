// The one number of the secrets (ADR-0049 §3.5, docs/analisis/inventario-de-numeros.md §3): the seconds the test of a
// secret before saving it (a cheap request to its service) may take before it counts as unreachable. A business
// number, bounded by its own minimum and maximum; its field is of «Todo número se configura en Administración».
export const secretSettings = {
  secretTestSeconds: { initial: 10, min: 2, max: 30 },
} as const satisfies Record<string, { initial: number; min: number; max: number }>;
