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

// What an opening waits for the network before showing the app as it was last kept: opening it must stay fast with a bad
// signal (time.appStart, RNF-20).
const OPENING_MS = 1000;
// The builds kept: this one and the two before it, for the pages of theirs that may still be open.
const KEPT_BUILDS = 3;

const fromCache = async (file: string, request: Request): Promise<Response> =>
  (await caches.match(file, { cacheName: build.cache })) ?? fetch(request);

// The published app, or nothing: no network, the server restarting for a deploy, or no answer within ms (the request is
// then cut: nobody would read it).
const published = async (request: Request, ms?: number): Promise<Response | null> => {
  const cut = new AbortController();
  const timer = ms && setTimeout(() => cut.abort(), ms);
  try {
    const response = await fetch(request, { signal: cut.signal });
    return response.ok ? response : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

// A page that opens is always the published version (ADR-0036 §4), and without network, or past OPENING_MS, the one
// kept. The link of a computer's QR (RF-US-02) and a reload (the «Actualizar» of RF-GE-04) wait for the network as long
// as it takes: they need it anyway, and an older version may not know what to do with the link.
const openPage = async (request: Request): Promise<Response> => {
  const isPatient = request.cache === "no-cache" || new URL(request.url).hash.startsWith("#qr=");
  return (await published(request, isPatient ? undefined : OPENING_MS)) ?? fromCache("index.html", request);
};

// A file of an older build, for a page of it still open: the server no longer has it.
const fromAnyBuild = async (request: Request): Promise<Response> =>
  (await caches.match(request)) ?? fetch(request);

const respond = (request: Request, path: string): Promise<Response> | undefined => {
  if (path.startsWith("api/")) return undefined;
  if (request.mode === "navigate") return openPage(request);
  if (files.has(path)) return fromCache(path, request);
  return path.startsWith("assets/") ? fromAnyBuild(request) : undefined;
};

// Whether the worker in charge is of the versions that showed the kept app first (their caches are «app-…»), or there is
// none.
const isFirstOfItsKind = (names: string[]): boolean =>
  names.every((name) => name === build.cache || name.startsWith("app-"));

const forget = async (names: string[]): Promise<void> =>
  void (await Promise.all(names.map(async (name) => caches.delete(name))));

const install = async (): Promise<void> => {
  const cache = await caches.open(build.cache);
  await cache.addAll(build.files);
  const names = await caches.keys();
  // With pages always open none of the workers waiting takes over: the first caches (the one in charge is there) and the
  // last are enough.
  await forget(names.slice(KEPT_BUILDS, -KEPT_BUILDS));
  const worker = globalThis as unknown as { skipWaiting: () => Promise<void> };
  if (isFirstOfItsKind(names)) await worker.skipWaiting();
};

// It takes over when the pages close, as the browser does by itself, never while one is loading: whichever worker is in
// charge, what opens is the published version. Only over one of the versions before, which did not do so, it takes over
// at once: on a phone the pages may take days to close. Either way a page already open goes on with its code (RNF-17).
addEventListener("install", (event) => (event as ExtendableEvent).waitUntil(install()));

addEventListener("activate", (event) => {
  const old = caches.keys().then((names) => names.slice(0, -KEPT_BUILDS));
  const deleted = old.then(async (names) => forget(names.filter((name) => name !== build.cache)));
  (event as ExtendableEvent).waitUntil(deleted);
});

addEventListener("fetch", (event) => {
  const fetchEvent = event as FetchEvent;
  const url = new URL(fetchEvent.request.url);
  if (url.origin !== scope.origin) return;
  const response = respond(fetchEvent.request, url.pathname.slice(scope.pathname.length));
  if (response) fetchEvent.respondWith(response);
});
