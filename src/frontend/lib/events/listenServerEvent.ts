// Events from the server (ADR-0030 §1): one EventSource for the whole app, open only while someone listens and
// the screen is visible; hidden, it closes, so nothing stays open with the screen off. The browser reconnects
// it by itself after a network drop. Returns the function that stops listening.
// A state (§3) is sent once, when a channel opens or closes: a listener of a state that joins an open channel gets
// the last one it sent, or it would wait for the next change.
type Listener = (data: unknown) => void;

const eventsPath = "/api/events";
const listeners = new Map<string, Set<Listener>>();
// What the open channel sent last, by name; a new channel starts empty.
const latest = new Map<string, unknown>();
let source: EventSource | null = null;

const dispatch = (message: MessageEvent<string>): void => {
  const { name, data } = JSON.parse(message.data) as { name: string; data: unknown };
  latest.set(name, data);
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
    latest.clear();
  }
};

// A listener of a state that joins an open channel: the last one it sent.
const giveLatest = (name: string, listener: Listener): void => {
  if (latest.has(name)) listener(latest.get(name));
};

export const listenServerEvent = <T>(
  name: string,
  listener: (data: T) => void,
  { isState = false } = {},
): (() => void) => {
  const own = listeners.get(name) ?? new Set<Listener>();
  listeners.set(name, own.add(listener as Listener));
  // The same function is added once, however many times it is asked.
  document.addEventListener("visibilitychange", sync);
  sync();
  if (isState) giveLatest(name, listener as Listener);
  return () => {
    own.delete(listener as Listener);
    if (own.size === 0) listeners.delete(name);
    sync();
  };
};
