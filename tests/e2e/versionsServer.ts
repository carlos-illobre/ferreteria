// End-to-end tests (ADR-0036, ADR-0046): the published site over time, on a port of its own: first an older version of
// the app, then the one under test, both on the tests' real server (its /api). The older one is the same build changed
// so that it does not know the link of a computer's QR, as the versions before it; its service worker may be the one
// those versions had (legacyWorker), which kept showing the app it had until every page closed.
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, request, type IncomingMessage, type ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { e2ePort } from "./e2eSession";

const BUILD = "dist/frontend";
export const versionsPort = e2ePort + 2;

// What the service worker did until RF-US-02's links: the kept app first, and the new worker waits.
const legacyWorker = (build: string): string => `const build = ${build};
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
const buildIn = (worker: string): string => /\{\s*"?cache"?:.*?\]\s*\}/s.exec(worker)?.[0] ?? "";

const textFiles = async (dir: string): Promise<string[]> =>
  (await readdir(dir, { recursive: true })).filter((file) => /\.(js|css|html)$/.test(file));

const olderBuild = async (isLegacy: boolean): Promise<string> => {
  const dir = await mkdtemp(join(tmpdir(), "ferrebress-older-"));
  await cp(BUILD, dir, { recursive: true, filter: (from) => !from.endsWith(".br") });
  for (const file of await textFiles(dir)) {
    const older = renamed(await readFile(join(dir, file), "utf8"));
    await rm(join(dir, file));
    await writeFile(join(dir, renamed(file)), file === "sw.js" ? older : older.replaceAll("#qr=", "#no="));
  }
  const file = join(dir, "sw.js");
  const worker = (await readFile(file, "utf8")).replace(
    /build-[0-9a-f]{12}/,
    isLegacy ? "app-older" : "build-older",
  );
  await writeFile(file, isLegacy ? legacyWorker(buildIn(worker)) : worker);
  return dir;
};

const types: Record<string, string> = {
  ".js": "text/javascript",
  ".html": "text/html",
  ".css": "text/css",
  ".svg": "image/svg+xml",
};

export interface VersionsServer {
  origin: string;
  // From now on the site has the version under test.
  publish: () => void;
  // How long its pages take to answer, as with a bad signal.
  slowPages: (ms: number) => void;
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

export const versionsServer = async ({ isLegacy = false } = {}): Promise<VersionsServer> => {
  const older = await olderBuild(isLegacy);
  let root = older;
  let pageMs = 0;
  const server = createServer((from, to) => {
    const path = new URL(from.url ?? "/", "http://localhost").pathname;
    if (path.startsWith("/api/")) return toApi(from, to);
    const isFile = extname(path) !== "";
    const file = join(root, isFile ? path : "index.html");
    const answer = (): void =>
      void readFile(file).then(
        (body) => {
          to.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream" });
          to.end(body);
        },
        () => to.writeHead(404).end(),
      );
    setTimeout(answer, isFile ? 0 : pageMs);
  });
  await new Promise<void>((done) => server.listen(versionsPort, done));
  return {
    origin: `http://localhost:${versionsPort}`,
    publish: () => void (root = BUILD),
    slowPages: (ms) => void (pageMs = ms),
    close: async () => {
      server.closeAllConnections();
      await new Promise((done) => server.close(done));
      await rm(older, { recursive: true });
    },
  };
};
