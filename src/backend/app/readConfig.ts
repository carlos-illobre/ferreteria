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
  // LISTEN_SOCKET: a Unix socket to listen on instead of HOST and PORT, the one only the shared Caddy can open
  // (deploy/README.md, «Cómo se conecta Caddy con cada aplicación: socket»; ADR-0043 §3). Unset: TCP.
  socket: string | undefined;
  dbFile: string;
  staticDir: string;
  version: string;
}

export const readConfig = (env: Record<string, string | undefined>): ServerConfig => {
  const value = (name: keyof typeof defaults): string => env[name] ?? defaults[name];
  return {
    host: value("HOST"),
    port: Number(value("PORT")),
    socket: env.LISTEN_SOCKET || undefined,
    dbFile: value("DB_FILE"),
    staticDir: value("STATIC_DIR"),
    version: value("VERSION"),
  };
};
