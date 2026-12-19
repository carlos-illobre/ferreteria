// The routes of the common services, with session and ahead of no-store (an endless stream, and files with cache
// headers of their own): the event channel (ADR-0030) and the stored files (ADR-0026 §6).
import { Hono } from "hono";
import type { AppEnv } from "./appEnv";
import { events } from "./events";
import { serveFile } from "./serveFile";
import { sessionCheck } from "./sessionCheck";

export const commonRoutes = new Hono<AppEnv>()
  .get("/events", sessionCheck, events.stream)
  .get("/files/:name", sessionCheck, serveFile);
