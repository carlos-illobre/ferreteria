// ADR-0010: ?case=<id> picks which mock an api.ts returns, to compare each case with the mockup.
// Vite replaces import.meta.env.DEV with false in production, so the build drops it.
export const devCase = (): string | null =>
  import.meta.env.DEV ? new URLSearchParams(window.location.search).get("case") : null;
