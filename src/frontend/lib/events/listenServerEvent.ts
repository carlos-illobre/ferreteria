// Events from the server (ADR-0030 §1): one EventSource for the whole app, open only while someone listens and
// the screen is visible; hidden, it closes, so nothing stays open with the screen off. The browser reconnects
// it by itself after a network drop, but not after an answer of the server that is not a channel (a 502 while it
// restarts): reopening.ts does it. Once it is back, whoever may have missed something asks for it (onMissed). Returns
// the function that stops listening.
// A state (§3) is sent once, when a channel opens or closes: a listener of a state that joins an open channel gets
// the last one it sent, or it would wait for the next change.
import { createReopening } from "./reopening";
import { stateEvents } from "./stateEvents";

type Listener = (data: unknown) => void;

const eventsPath = "/api/events";
const listeners = new Map<string, Set<Listener>>();
// The last of each state (stateEvents) the open channel sent; a new channel starts empty.
const latest = new Map<string, unknown>();
// What to ask for once a channel that was cut is back.
const missed = new Set<() => void>();
let source: EventSource | null = null;
let wasCut = false;

const dispatch = (message: MessageEvent<string>): void => {
  const { name, data } = JSON.parse(message.data) as { name: string; data: unknown };
  if (stateEvents.has(name)) latest.set(name, data);
  for (const listener of listeners.get(name) ?? []) listener(data);
};

const onOpen = (): void => {
  reopening.opened();
  if (!wasCut) return;
  wasCut = false;
  for (const ask of missed) ask();
};

const openSource = (): EventSource => {
  const opened = new EventSource(eventsPath);
  opened.onmessage = dispatch;
  opened.onopen = onOpen;
  opened.onerror = () => {
    wasCut = true;
    // Otherwise the browser is already trying again.
    if (opened.readyState !== opened.CLOSED) return;
    latest.clear();
    reopening.later();
  };
  return opened;
};

const reopening = createReopening(() => void (source = openSource()));

const closeSource = (): void => {
  reopening.stop();
  source?.close();
  source = null;
  latest.clear();
  // Hidden, what was missed still is; with nobody listening, nobody missed it.
  if (listeners.size === 0) wasCut = false;
};

const sync = (): void => {
  const isWanted = listeners.size > 0 && document.visibilityState === "visible";
  if (isWanted) source ??= openSource();
  else closeSource();
};

// RF-US-10: somebody came in again over an ended session, maybe with another account: the channel starts anew for them,
// and what was missed is asked for. Hidden, it opens once it is seen.
export const restartEvents = (): void => {
  closeSource();
  wasCut = listeners.size > 0;
  sync();
};

// A listener of a state that joins an open channel: the last one it sent.
const giveLatest = (name: string, listener: Listener, isState: boolean): void => {
  if (isState && latest.has(name)) listener(latest.get(name));
};

export interface ListenOptions {
  // What the server sends once, when a channel opens or closes (§3).
  isState?: boolean;
  // The channel was cut with the screen visible and is back: what was sent meanwhile did not arrive.
  onMissed?: () => void;
}

export const listenServerEvent = <T>(
  name: string,
  listener: (data: T) => void,
  { isState = false, onMissed = () => undefined }: ListenOptions = {},
): (() => void) => {
  const own = listeners.get(name) ?? new Set<Listener>();
  listeners.set(name, own.add(listener as Listener));
  missed.add(onMissed);
  // The same function is added once, however many times it is asked.
  document.addEventListener("visibilitychange", sync);
  sync();
  giveLatest(name, listener as Listener, isState);
  return () => {
    own.delete(listener as Listener);
    missed.delete(onMissed);
    if (own.size === 0) listeners.delete(name);
    sync();
  };
};
