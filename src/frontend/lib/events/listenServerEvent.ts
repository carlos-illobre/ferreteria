// Events from the server (ADR-0030 §1): one EventSource for the whole app, open only while someone listens and
// the screen is visible; hidden, it closes, so nothing stays open with the screen off. The browser reconnects
// it by itself after a network drop. Returns the function that stops listening.
type Listener = (data: unknown) => void;

const eventsPath = "/api/events";
const listeners = new Map<string, Set<Listener>>();
let source: EventSource | null = null;

const dispatch = (message: MessageEvent<string>): void => {
  const { name, data } = JSON.parse(message.data) as { name: string; data: unknown };
  for (const listener of listeners.get(name) ?? []) listener(data);
};

const openSource = (): EventSource => {
  const opened = new EventSource(eventsPath);
  opened.onmessage = dispatch;
  return opened;
};

const sync = (): void => {
  const isWanted = listeners.size > 0 && document.visibilityState === "visible";
  if (isWanted) source ??= openSource();
  else {
    source?.close();
    source = null;
  }
};

export const listenServerEvent = <T>(name: string, listener: (data: T) => void): (() => void) => {
  const own = listeners.get(name) ?? new Set<Listener>();
  listeners.set(name, own.add(listener as Listener));
  // The same function is added once, however many times it is asked.
  document.addEventListener("visibilitychange", sync);
  sync();
  return () => {
    own.delete(listener as Listener);
    if (own.size === 0) listeners.delete(name);
    sync();
  };
};
