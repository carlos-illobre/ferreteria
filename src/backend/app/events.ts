// Server to device (ADR-0030): GET /api/events opens one channel per session while the screen is visible;
// send() reaches every open channel of the same user and nobody else's; sendAll() every open channel (ADR-0029
// §3, «el catálogo cambió»). The channels live in this process's memory (§5): one sent during a deploy may be
// lost. Presence (§3): each open or close tells the user's channels whether a phone and a computer are connected.
// A channel lives only as long as its session (ADR-0043 §4): «Salir» and quitar un correo close it at once (close());
// each keep-alive checks the session again, so a phone locked at 23:59 or a session that expired closes it too.
// An account taken away hears it on the channel (RF-US-31): EventSource cannot read the code of a 401.
import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import { streamSSE } from "hono/streaming";
import type { ServerEvents } from "@shared/events/types";
import type { AppEnv } from "./appEnv";
import { findSession } from "./findSession";
import { hashToken } from "./hashToken";
import { sessionCookie } from "./sessionCookie";

interface Channel {
  device: AppEnv["Variables"]["session"]["device"];
  // The hash of the session's token: «Salir» closes only that device's channel.
  sessionHash: string;
  write: (text: string) => void;
  close: () => void;
}

// Without traffic the mobile network or a proxy drops an idle connection (§1).
const keepAliveMs = 50_000;
const channels = new Map<string, Set<Channel>>();

const eventText = <K extends keyof ServerEvents>(name: K, data: ServerEvents[K]): string =>
  `data: ${JSON.stringify({ name, data })}\n\n`;

const send = <K extends keyof ServerEvents>(userId: string, name: K, data: ServerEvents[K]): void => {
  for (const channel of channels.get(userId) ?? []) channel.write(eventText(name, data));
};

const sendAll = <K extends keyof ServerEvents>(name: K, data: ServerEvents[K]): void => {
  for (const userId of channels.keys()) send(userId, name, data);
};

const tellPresence = (userId: string, own: Set<Channel>): void => {
  const devices = new Set([...own].map((channel) => channel.device));
  send(userId, "presence", {
    isPhoneConnected: devices.has("phone"),
    isComputerConnected: devices.has("computer"),
  });
};

// The channels of a user, or only those of one of their sessions, end.
const close = (userId: string, sessionHash?: string): void => {
  for (const channel of channels.get(userId) ?? [])
    if (!sessionHash || channel.sessionHash === sessionHash) channel.close();
};

// The keep-alive goes only while the session still lets this device in.
const keepAlive = async (c: Context<AppEnv>, channel: Channel): Promise<void> => {
  if (await findSession(c)) channel.write(": keep-alive\n\n");
  else channel.close();
};

const stream = (c: Context<AppEnv>): Response =>
  streamSSE(c, async (sse) => {
    const { userId, device } = c.var.session;
    const own = channels.get(userId) ?? new Set<Channel>();
    // The session check let the request in, so the cookie is there.
    const sessionHash = hashToken(String(getCookie(c, sessionCookie)));
    const write = (text: string): void => void sse.write(text);
    const channel: Channel = { device, sessionHash, write, close: () => sse.abort() };
    const ended = new Promise<void>((resolve) => sse.onAbort(resolve));
    channels.set(userId, own.add(channel));
    tellPresence(userId, own);
    const timer = setInterval(() => void keepAlive(c, channel), keepAliveMs);
    await ended;
    clearInterval(timer);
    own.delete(channel);
    tellPresence(userId, own);
    if (own.size === 0) channels.delete(userId);
  });

// RF-US-31: the channel of a session whose account was taken away says so and ends; the browser's next try (the
// channel closed by close() or a keep-alive comes back here) hears it again until the app leaves.
const removed = (c: Context<AppEnv>): Response =>
  streamSSE(c, async (sse) => {
    await sse.write(eventText("accountRemoved", {}));
  });

export const events = { stream, removed, send, sendAll, close };
