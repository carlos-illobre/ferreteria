// ADR-0049 §3.5: the main button of the windows whose value is tried before it is kept.
export const testAndSave = (isSaving: boolean) =>
  ({
    saveText: isSaving ? "Probando…" : "Probar y guardar",
    saveLook: { variant: "primary", icon: "shield-check", isBusy: isSaving },
  }) as const;
