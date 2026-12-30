// ADR-0036 RF-US-12: the app's own service worker. It keeps the build in a cache so the frame opens without
// network; it never touches /api nor the photos (ADR-0026), which are not build files.
// ADR-0036 §6 (S11 NEW-21): whoever sits at the browser can rewrite that cache, or fill another with the same name, and
// what it holds becomes code in the next person's page. So nothing kept is served without its bytes being the build's:
// their hashes travel in this file, which the browser keeps out of the page's reach. Only the bytes come from the
// cache: the type and the headers of the answer, the CSP among them, are the ones written here.

// The DOM types lack the service worker's events; only what this file uses.
interface ExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void;
}
interface FetchEvent extends ExtendableEvent {
  readonly request: Request;
  readonly clientId: string;
  // The page that is opening, for its own request.
  readonly resultingClientId: string;
  respondWith(response: Promise<Response>): void;
}
interface Clients {
  get(id: string): Promise<{ postMessage(message: unknown): void } | undefined>;
}

// Written by the build (tools/vite/serviceWorker.ts): the build's files, relative to this file, each with its hash (as in
// `integrity`) and its type; the headers of index.html; and a cache name that changes when any of them does.
declare const __BUILD__: {
  cache: string;
  files: Record<string, [integrity: string, type: string]>;
  pageHeaders: Record<string, string>;
};
const build = __BUILD__;
const files = new Map(Object.entries(build.files));
const scope = new URL("./", location.href);
const worker = globalThis as unknown as { clients: Clients; skipWaiting: () => Promise<void> };

const PAGE = "index.html";
// What an opening waits for the network before showing the app as it was last kept: opening it must stay fast with a bad
// signal (time.appStart, RNF-20).
const OPENING_MS = 1000;
// How the caches of the workers that check what they serve are called (tools/vite/serviceWorker.ts).
const CHECKED = "checked-";

const integrityOf = async (bytes: ArrayBuffer): Promise<string> => {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return `sha256-${btoa(String.fromCharCode(...hash))}`;
};

// A file of the build from the site. The browser itself refuses an answer that is not it, and it is asked for once more
// past the browser's own cache, which may have been told to keep a wrong one for a year.
const fromSite = async (file: string): Promise<Response> => {
  const integrity = files.get(file)?.[0] ?? "";
  return fetch(file, { integrity }).catch(() => fetch(file, { integrity, cache: "reload" }));
};

const keep = async (file: string): Promise<void> => {
  const answer = await fromSite(file);
  await (await caches.open(build.cache)).put(file, answer);
};

// RF-AN-05: the page that asks tells Anomalías (app/keptFiles.ts). The one that found a changed file may be gone by then:
// what no page heard waits for the next one that asks for anything.
const untold = new Set<string>();
const tellPage = async (event: FetchEvent): Promise<void> => {
  if (untold.size === 0) return;
  const page = await worker.clients.get(event.resultingClientId || event.clientId);
  if (!page) return;
  for (const file of untold) page.postMessage({ changedFile: file });
  untold.clear();
};

// The answer as it was kept, for the code the browser already compiled when it was: made again, it compiles it at every
// opening. Only a script asked from its own address: with its bytes checked, no other header changes what it does.
const isOwnScript = ({ type, url, headers }: Response, file: string): boolean =>
  type === "basic" &&
  url === new URL(file, scope).href &&
  /^text\/javascript\b/.test(headers.get("Content-Type") ?? "");

// Its bytes, already checked, with the type and the headers written here.
const madeAgain = (bytes: ArrayBuffer, file: string): Response => {
  const headers = file === PAGE ? build.pageHeaders : {};
  return new Response(bytes, { headers: { ...headers, "Content-Type": files.get(file)?.[1] ?? "" } });
};

// The kept file, or why it cannot be served: it is missing, or it is not the build's. Checked every time it is served, on
// the same bytes that are answered: checked once, it could be changed right after.
const kept = async (file: string): Promise<Response | "missing" | "changed"> => {
  const found = await caches.match(file, { cacheName: build.cache });
  if (!found) return "missing";
  const bytes = await found.clone().arrayBuffer();
  if ((await integrityOf(bytes)) !== files.get(file)?.[0]) {
    untold.add(file);
    return "changed";
  }
  return isOwnScript(found, file) ? found : madeAgain(bytes, file);
};

// Once one file is wrong any other may be, also one no page asks for until there is no network: all are checked, the
// page first, and the wrong ones kept again. One round at a time, whoever finds the next.
let repairing: Promise<void> | null = null;
const repairAll = async (event: FetchEvent): Promise<void> => {
  for (const file of new Set([PAGE, ...files.keys()])) {
    const answer = await kept(file);
    if (answer === "changed") await tellPage(event);
    // If it cannot be (no network, a newer version published), the next opening tries again.
    if (typeof answer === "string") await keep(file).catch(() => undefined);
  }
};
const repair = (event: FetchEvent): Promise<void> =>
  (repairing ??= repairAll(event)
    .catch(() => undefined)
    .finally(() => (repairing = null)));

const fromCache = async (event: FetchEvent, file: string): Promise<Response> => {
  const answer = await kept(file).catch(() => "missing" as const);
  event.waitUntil(tellPage(event));
  if (typeof answer !== "string") return answer;
  event.waitUntil(repair(event));
  // The page may be of a newer version, which is as good: the site's, whatever it is.
  return file === PAGE ? fetch(event.request) : fromSite(file);
};

// The published page never reads the kept one, which is what opens without network: it is checked on its own, once the
// page has its answer.
const checkPage = async (event: FetchEvent): Promise<void> => {
  if (typeof (await kept(PAGE)) === "string") await repair(event);
};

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
const openPage = async (event: FetchEvent): Promise<Response> => {
  const { request } = event;
  const isPatient = request.cache === "no-cache" || new URL(request.url).hash.startsWith("#qr=");
  const response = await published(request, isPatient ? undefined : OPENING_MS);
  if (!response) return fromCache(event, PAGE);
  event.waitUntil(checkPage(event).catch(() => undefined));
  return response;
};

// A file of another version (its page is still open, or opened before this worker was replaced) cannot be checked: the
// browser asks for it as if there were no worker, and has it in its own cache, which no page can write.
const respond = (event: FetchEvent, path: string): Promise<Response> | undefined => {
  if (path.startsWith("api/")) return undefined;
  // ADR-0063: the page an employee opens their receipt with is not the app: nothing of it is kept, nor is the app shown in its place.
  if (/^recibo(\.html)?$/.test(path)) return undefined;
  if (event.request.mode === "navigate") return openPage(event);
  return files.has(path) ? fromCache(event, path) : undefined;
};

const forget = async (names: string[]): Promise<void> =>
  void (await Promise.all(names.map(async (name) => caches.delete(name))));

const install = async (): Promise<void> => {
  await Promise.all([...files.keys()].map(keep));
  const names = await caches.keys();
  // With pages always open the workers waiting are replaced without ever taking over: only the first cache (the one in
  // charge's) and this one are of use.
  await forget(names.slice(1).filter((name) => name !== build.cache));
  if (names.some((name) => !name.startsWith(CHECKED))) await worker.skipWaiting();
};

// It takes over when the pages close, as the browser does by itself, never while one is loading: whichever worker is in
// charge, what opens is the published version. Only over one of the versions before, which served what it kept
// unchecked, it takes over at once: on a phone the pages may take days to close. Either way a page already open goes on
// with its code (RNF-17).
addEventListener("install", (event) => (event as ExtendableEvent).waitUntil(install()));

// The caches before its own are of workers already gone.
addEventListener("activate", (event) => {
  const names = caches.keys();
  (event as ExtendableEvent).waitUntil(names.then((all) => forget(all.slice(0, all.indexOf(build.cache)))));
});

addEventListener("fetch", (event) => {
  const fetchEvent = event as FetchEvent;
  const url = new URL(fetchEvent.request.url);
  if (url.origin !== scope.origin) return;
  const response = respond(fetchEvent, url.pathname.slice(scope.pathname.length));
  if (response) fetchEvent.respondWith(response);
});
