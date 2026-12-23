// The routes of the common services, with session and ahead of no-store (an endless stream, and files with cache
// headers of their own): the event channel (ADR-0030) and the stored files (ADR-0026 §6), these only to whoever holds
// the permission of some screen that shows files (ADR-0047 §3); serveFile asks for the one of each file.
import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { allow } from "./access";
import type { AppEnv } from "./appEnv";
import { SigninError } from "@modules/signin/server/signinError";
import { events } from "./events";
import { everyFileReader } from "./fileReaders";
import { serveFile } from "./serveFile";
import { signin } from "./signin";

// RF-US-31: an EventSource cannot read a 401's code, so an account taken away gets a channel that tells it.
const channelSession = createMiddleware<AppEnv>((c, next) =>
  signin.sessionCheck(c, next).catch((error: unknown) => {
    if (error instanceof SigninError && error.code === "account_removed") return events.removed(c);
    throw error;
  }),
);

export const commonRoutes = new Hono<AppEnv>()
  .get("/events", channelSession, events.stream)
  .get("/files/:name", signin.sessionCheck, allow.anyOf(...everyFileReader), serveFile);
