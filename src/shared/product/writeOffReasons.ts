// RF-IN-08, RF-IN-12, CU-08: the chips of «Dar de baja» and the reason each one is saved as; anything else is what was
// written for «Otro».
export const writeOffReasons = {
  Rota: "breakage",
  Vencida: "expired",
  "Uso interno": "ownUse",
} as const satisfies Record<string, string>;
