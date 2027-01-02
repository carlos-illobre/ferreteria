// ADR-0068 §5: with SITE_HOSTS, only the addresses the installer was given open the app, whatever the web server in front lets through:
// the links it mails and what it tells Google carry the address that was asked for (siteOrigin), which whoever asks writes.
// Without it (development, tests, a server installed before) any does. The health check is asked from the machine itself.
// Answered here and not thrown: whoever scans the internet would fill Anomalías.
import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "./appEnv";

const refusal =
  "Esta no es la dirección de la aplicación. Si lo es, al servidor web de adelante le falta pasar el Host que pidió el navegador.";

export const knownHost =
  (hosts: readonly string[]): MiddlewareHandler<AppEnv> =>
  async (c, next) => {
    // A name written whole ends in a dot: the same address.
    const asked = new URL(c.req.url).hostname.replace(/\.$/, "");
    const isKnown = hosts.length === 0 || hosts.includes(asked);
    if (!isKnown && c.req.path !== "/api/health") return c.text(refusal, 421);
    return next();
  };
