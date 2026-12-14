// ADR-0010: ?case=<id> picks which mock an api.ts returns, to compare each case with the mockup; other
// states of the mockup's «Estados» panel have their own parameter (?code=unknown).
// Vite replaces import.meta.env.DEV with false in production, so the build drops it.
export const devCase = (param = "case"): string | null =>
  import.meta.env.DEV ? new URLSearchParams(window.location.search).get(param) : null;
