// End-to-end tests (ADR-0036, ADR-0046): the published site over time, on a port of its own: first an older version of
// the app, then the one under test, both on the tests' real server (its /api). The older one is the same build changed
// so that it does not know the link of a computer's QR, as the versions before it; its service worker may be one of
// before (legacyWorker), which kept showing the app it had until every page closed and served it unchecked.
import { cp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, request, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, join } from "node:path";
import { siteHeaders } from "../../src/shared/security/siteHeaders.ts";
import { buildList } from "../../tools/vite/serviceWorker.ts";
import { e2ePort } from "./e2eSession";
import { tempFolder } from "../../tools/tempFolder.ts";

const BUILD = "dist/frontend";
export const versionsPort = e2ePort + 2;

// What the service worker did until RF-US-02's links: the kept app first, and the new worker waits.
const legacyWorker = (
  cache: string,
  kept: string[],
): string => `const build = ${JSON.stringify({ cache, files: kept })};
const files = new Set(build.files);
const kept = async (file, request) =>
  (await caches.match(file, { cacheName: build.cache })) ?? fetch(request);
addEventListener("install", (event) =>
  event.waitUntil(caches.open(build.cache).then((cache) => cache.addAll(build.files))));
addEventListener("fetch", (event) => {
  const path = new URL(event.request.url).pathname.slice(1);
  if (event.request.mode === "navigate" && !path.startsWith("api/")) {
    event.respondWith(event.request.cache === "no-cache" ? fetch(event.request) : kept("index.html", event.request));
  } else if (files.has(path)) event.respondWith(kept(path, event.request));
});`;

// A hashed name of the build, which the older version has different, as any file that changed: two versions never share
// one with different contents.
const renamed = (text: string): string => text.replace(/(-[\w-]{8})\.(js|css)\b/g, "$1-older.$2");
// What the build wrote in its service worker, with the hash of each file.
const listIn = (worker: string): string => {
  const [list] = /\{"cache":.*?"pageHeaders":\{.*?\}\}/s.exec(worker) ?? [];
  if (!list) throw new Error("sw.js has no list of the build's files");
  return list;
};

// How the caches of the workers of before are called: the ones that showed the kept app first, and the ones after.
export type LegacyKind = "app" | "build";

const textFiles = async (dir: string): Promise<string[]> =>
  (await readdir(dir, { recursive: true })).filter((file) => /\.(js|css|html)$/.test(file));

// The older worker: its list is of the older files.
const olderWorker = async (dir: string, legacy?: LegacyKind): Promise<string> => {
  const worker = renamed(await readFile(join(dir, "sw.js"), "utf8"));
  const list = listIn(worker);
  const names = Object.keys((JSON.parse(list) as ReturnType<typeof buildList>).files);
  if (legacy) return legacyWorker(`${legacy}-older`, names);
  const older = names.map(async (name) => ({ name, content: await readFile(join(dir, name)) }));
  const { cache, ...rest } = buildList(await Promise.all(older));
  return worker.replace(list, () => JSON.stringify({ cache: `${cache}-older`, ...rest }));
};

const olderBuild = async (legacy?: LegacyKind): Promise<string> => {
  const dir = tempFolder();
  await cp(BUILD, dir, { recursive: true, filter: (from) => !from.endsWith(".br") });
  for (const file of (await textFiles(dir)).filter((name) => name !== "sw.js")) {
    const older = renamed(await readFile(join(dir, file), "utf8"));
    await rm(join(dir, file));
    await writeFile(join(dir, renamed(file)), older.replaceAll("#qr=", "#no="));
  }
  await writeFile(join(dir, "sw.js"), await olderWorker(dir, legacy));
  return dir;
};

const types: Record<string, string> = {
  ".js": "text/javascript",
  ".html": "text/html",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".txt": "text/plain",
};

export interface VersionsServer {
  origin: string;
  // From now on the site has the version under test.
  publish: () => void;
  // How long its pages take to answer, as with a bad signal.
  slowPages: (ms: number) => void;
  // From now on its hashed files are another text, which the browser is told to keep for a year, or the right ones again.
  breakFiles: (isBroken: boolean) => void;
  // The files it was asked for since the last time it said.
  takeAsked: () => string[];
  close: () => Promise<void>;
}

// From an address of its own: the limits by network (live codes, failed attempts: ADR-0031 §4 and §8) are not spent by
// the rest of the run.
const from127 = { host: "127.0.0.1", localAddress: "127.0.0.22" };

const toApi = (from: IncomingMessage, to: ServerResponse): void => {
  const { method, headers, url: path } = from;
  const call = request({ ...from127, port: e2ePort, method, headers, path }, (answer) => {
    to.writeHead(answer.statusCode ?? 500, answer.headers);
    answer.pipe(to);
  });
  call.on("error", () => to.destroy());
  to.on("close", () => call.destroy());
  from.pipe(call);
};

const headersOf = (file: string): Record<string, string> => ({
  "Content-Type": types[extname(file)] ?? "application/octet-stream",
});

const sendFile = async (to: ServerResponse, file: string): Promise<void> => {
  const body = await readFile(file).catch(() => null);
  if (!body) return void to.writeHead(404).end();
  to.writeHead(200, { ...siteHeaders, ...headersOf(file) }).end(body);
};

const sendBroken = (to: ServerResponse, file: string): void => {
  const forAYear = { "Cache-Control": "public, max-age=31536000, immutable" };
  to.writeHead(200, { ...headersOf(file), ...forAYear }).end("/* broken */");
};

export const versionsServer = async ({ legacy }: { legacy?: LegacyKind } = {}): Promise<VersionsServer> => {
  const older = await olderBuild(legacy);
  const now = { root: older, pageMs: 0, isBroken: false, asked: [] as string[] };
  const server = createServer((from, to) => {
    const path = new URL(String(from.url), "http://localhost").pathname;
    if (path.startsWith("/api/")) return toApi(from, to);
    now.asked.push(path);
    if (now.isBroken && path.startsWith("/assets/")) return sendBroken(to, path);
    if (extname(path) !== "") return void sendFile(to, join(now.root, path));
    const page = join(now.root, "index.html");
    setTimeout(() => void sendFile(to, page), now.pageMs);
  });
  await new Promise<void>((done) => server.listen(versionsPort, done));
  return {
    origin: `http://localhost:${versionsPort}`,
    publish: () => void (now.root = BUILD),
    slowPages: (ms) => void (now.pageMs = ms),
    breakFiles: (isBroken) => void (now.isBroken = isBroken),
    takeAsked: () => now.asked.splice(0),
    close: async () => {
      server.closeAllConnections();
      await new Promise((done) => server.close(done));
      await rm(older, { recursive: true });
    },
  };
};
