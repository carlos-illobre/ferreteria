// The instance's settings, from its environment (ADR-0032: settings and secrets live in the server's env, never
// in the repository). The defaults are the ones of `pnpm dev:full`; the container sets its own.
const defaults = {
  HOST: "127.0.0.1",
  PORT: "3001",
  DB_FILE: ".data/ferrebress.db",
  STATIC_DIR: "dist/frontend",
  // The deployed commit, informed by /api/health (ADR-0041 §6).
  VERSION: "dev",
};

export interface ServerConfig {
  host: string;
  port: number;
  dbFile: string;
  staticDir: string;
  version: string;
}

export const readConfig = (env: Record<string, string | undefined>): ServerConfig => {
  const value = (name: keyof typeof defaults): string => env[name] ?? defaults[name];
  return {
    host: value("HOST"),
    port: Number(value("PORT")),
    dbFile: value("DB_FILE"),
    staticDir: value("STATIC_DIR"),
    version: value("VERSION"),
  };
};
