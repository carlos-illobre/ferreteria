// The instance's settings, from its environment (ADR-0032: settings and secrets live in the server's env, never
// in the repository). The defaults are the ones of `pnpm dev:full`; the container sets its own.
import { trustedProxies, type IsTrustedProxy } from "./trustedProxies";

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
  // LISTEN_SOCKET: a Unix socket to listen on instead of HOST and PORT, the one only the machine's web server can
  // open (deploy/README.md, «Cómo se conecta Caddy con cada aplicación: socket»; ADR-0043 §3). Unset: TCP.
  socket: string | undefined;
  // SITE_HOSTS: the addresses that open the app, separated by commas (knownHost). Unset: any.
  hosts?: readonly string[];
  // TRUSTED_PROXIES: whose X-Forwarded-For is believed, besides the socket's (trustedProxies). Unset: nobody's.
  isTrustedProxy?: IsTrustedProxy;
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
    hosts: (env.SITE_HOSTS ?? "")
      .split(",")
      .map((host) => host.trim().toLowerCase())
      .filter(Boolean),
    isTrustedProxy: trustedProxies(env.TRUSTED_PROXIES ?? ""),
    dbFile: value("DB_FILE"),
    staticDir: value("STATIC_DIR"),
    version: value("VERSION"),
  };
};
