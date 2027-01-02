// Starting an instance (ADR-0041 §2): migrate first, then the features' start tasks, then serve, and only then what
// they left for after listening, in the background (S3 SRV-4: a service that does not answer never holds the start
// nor the deploy's health check). A failed migration stops the start, so the deploy goes back to the previous version. Closing writes the metrics and
// records the orderly stop first (ADR-0024 §3). A start task that fails, before or after listening, also goes to
// Anomalías (RF-AN-05). It serves on the Unix socket of LISTEN_SOCKET, the one only the
// machine's web server can open (ADR-0043 §3), or else over TCP (development, tests, a container with a port); each request carries which.
import { chmodSync, lstatSync, mkdirSync, rmSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { dirname, join } from "node:path";
import {
  createAdaptorServer,
  type Http2Bindings,
  type HttpBindings,
  type ServerType,
} from "@hono/node-server";
import type { Hono } from "hono";
import { databaseFileRef, openDatabase } from "@backend/db/dialect";
import { migrate } from "@backend/db/migrate";
import { migrationFiles } from "@backend/db/migrationFiles";
import type { AppEnv } from "./appEnv";
import type { Clock } from "./clock";
import { renewDatabaseId } from "./databaseId";
import { earlyRefusals } from "./earlyRefusals";
import type { AfterListen, FeatureModules, StartContext } from "./featureModules";
import { startMetrics } from "./metrics";
import type { ServerConfig } from "./readConfig";
import { recordFailure } from "./recordFailure";
import { createServer } from "./server";
import { warnUnknownInstallation } from "./warnUnknownInstallation";

export interface RunningServer {
  // The TCP port; none on a socket.
  port: number | undefined;
  close: () => Promise<void>;
}

// ADR-0068 §6: how long a connection nobody uses stays open. Longer than the web servers in front keep theirs (Caddy, 2 minutes;
// nginx and most load balancers, 1): closed first here, a request just sent on it would be lost (a 502). Node's own times stay for a
// request that never ends: a minute for its headers (16 KB at most) and five for all of it.
const keepAliveMs = 130_000;

// The peer of each request (ADR-0043 §3): on the socket, the web server; over TCP, that connection's address.
const fetchOf =
  (app: Hono<AppEnv>, { socket, isTrustedProxy }: ServerConfig) =>
  (request: Request, { incoming }: HttpBindings | Http2Bindings): Response | Promise<Response> =>
    app.fetch(request, {
      ...(isTrustedProxy && { isTrustedProxy }),
      peer: socket === undefined ? { via: "tcp", address: incoming.socket.remoteAddress } : { via: "socket" },
    });

// A socket left by a run that did not stop in order goes first (anything else there makes listen fail). Once
// listening, its owner and its group may connect (660): the process's umask (0077) would leave it to the owner.
const listen = (server: ServerType, config: ServerConfig): Promise<number | undefined> =>
  new Promise((listening, failed) => {
    const { socket } = config;
    server.once("error", failed);
    if (socket === undefined) {
      server.listen(config.port, config.host, () => listening((server.address() as AddressInfo).port));
      return;
    }
    if (lstatSync(socket, { throwIfNoEntry: false })?.isSocket()) rmSync(socket);
    server.listen(socket, () => {
      chmodSync(socket, 0o660);
      listening(undefined);
    });
  });

interface StartTask {
  feature: string;
  task: AfterListen;
}

const recordStart = (start: StartContext, feature: string, error: unknown): Promise<void> =>
  recordFailure(start, { where: `tarea al arrancar: ${feature}`, error });

// Each feature's start task, one after another; what each leaves for after listening. One failing stops the start.
const runStartTasks = async (modules: FeatureModules, start: StartContext): Promise<StartTask[]> => {
  const left: StartTask[] = [];
  for (const [path, module] of Object.entries(modules.onStart)) {
    // "../lists/onStart.ts" → "lists".
    const feature = String(path.split("/")[1]);
    const task = await module.onStart(start).catch(async (error: unknown) => {
      await recordStart(start, feature, error);
      throw error;
    });
    if (task) left.push({ feature, task });
  }
  return left;
};

// One after another; one failing does not stop the others nor the server.
const runAfterListen = async (tasks: StartTask[], start: StartContext): Promise<void> => {
  for (const { feature, task } of tasks)
    await task().catch(async (error: unknown) => {
      console.error("A start task's work after listening failed:", error);
      await recordStart(start, feature, error);
    });
};

export const startServer = async (
  config: ServerConfig,
  modules: FeatureModules,
  clock: Clock,
): Promise<RunningServer> => {
  warnUnknownInstallation(process.env["BACKUP_ENVIRONMENT"]);
  // The stored files live next to the database, in the same volume (ADR-0026 §6).
  const filesDir = join(dirname(config.dbFile), "files");
  mkdirSync(filesDir, { recursive: true });
  const db = openDatabase(config.dbFile);
  await migrate(db, migrationFiles);
  await renewDatabaseId(db, { fileRef: databaseFileRef(config.dbFile), clock });
  const start = { db, clock, filesDir };
  const afterListen = await runStartTasks(modules, start);
  const metrics = await startMetrics({ db, clock });
  const app = createServer({
    db,
    clock,
    version: config.version,
    staticDir: config.staticDir,
    hosts: config.hosts ?? [],
    filesDir,
    modules,
    metrics,
  });
  const server = createAdaptorServer({
    fetch: fetchOf(app, config),
    // Without a Host it is the adapter that refuses, and not Node before anyone sees it (earlyRefusals).
    serverOptions: { keepAliveTimeout: keepAliveMs, requireHostHeader: false },
  });
  earlyRefusals(server as Server);
  const port = await listen(server, config);
  console.log(`Ferrebress: ${config.socket ?? `http://${config.host}:${String(port)}`}`);
  void runAfterListen(afterListen, start);
  const closeServer = (): Promise<void> => new Promise((closed) => server.close(() => closed(db.destroy())));
  return { port, close: () => metrics.stop().then(closeServer) };
};
