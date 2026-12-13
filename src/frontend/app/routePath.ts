// Routes live under the folder GitHub Pages serves the build from (ADR-0011): "/" locally.
const base = import.meta.env.BASE_URL.replace(/\/$/, "");

export const routePath = (path: string): string => base + path;
