// ADR-0036 RF-US-12: the app's own service worker. It keeps the build in a cache so the frame opens without
// network; it never touches /api nor the photos (ADR-0026), which are not build files.

// The DOM types lack the service worker's events; only what this file uses.
interface ExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void;
}
interface FetchEvent extends ExtendableEvent {
  readonly request: Request;
  respondWith(response: Promise<Response>): void;
}

// Written by the build (tools/vite/serviceWorker.ts): the build's files, relative to this file, and a cache
// name that changes when any of them does.
declare const __BUILD__: { cache: string; files: string[] };
const build = __BUILD__;
const files = new Set(build.files);
const scope = new URL("./", location.href);

const fromCache = async (file: string, request: Request): Promise<Response> =>
  (await caches.match(file, { cacheName: build.cache })) ?? fetch(request);

// Opening the app takes the cached frame; a reload asks for the newest app (the «Actualizar» of RF-GE-04
// reloads): network first, the cache without it. Anything else that is not a build file goes untouched.
const respond = (request: Request, path: string): Promise<Response> | undefined => {
  if (request.mode !== "navigate") return files.has(path) ? fromCache(path, request) : undefined;
  if (path.startsWith("api/")) return undefined;
  return request.cache === "no-cache"
    ? fetch(request).catch(async () => fromCache("index.html", request))
    : fromCache("index.html", request);
};

// The new version, installed in the background, takes over only when the app opens again, never in the
// middle of a sale (RNF-17).
addEventListener("install", (event) => {
  const cached = caches.open(build.cache).then(async (cache) => cache.addAll(build.files));
  (event as ExtendableEvent).waitUntil(cached);
});

addEventListener("activate", (event) => {
  const old = caches.keys().then((names) => names.filter((name) => name !== build.cache));
  const deleted = old.then(async (names) => Promise.all(names.map(async (name) => caches.delete(name))));
  (event as ExtendableEvent).waitUntil(deleted);
});

addEventListener("fetch", (event) => {
  const fetchEvent = event as FetchEvent;
  const url = new URL(fetchEvent.request.url);
  if (url.origin !== scope.origin) return;
  const response = respond(fetchEvent.request, url.pathname.slice(scope.pathname.length));
  if (response) fetchEvent.respondWith(response);
});
