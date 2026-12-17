// Server to device (ADR-0030): GET /api/events opens one channel per session while the screen is visible;
// send() reaches every open channel of the same user and nobody else's; sendAll() every open channel (ADR-0029
// §3, «el catálogo cambió»). The channels live in this process's memory (§5): one sent during a deploy may be
// lost. Presence (§3): each open or close tells the user's channels whether a phone and a computer are connected.
import type { Context } from "hono";
import { streamSSE } from "hono/streaming";
import type { ServerEvents } from "@shared/events/types";
import type { AppEnv } from "./appEnv";

interface Channel {
  device: AppEnv["Variables"]["session"]["device"];
  write: (text: string) => void;
}

// Without traffic the mobile network or a proxy drops an idle connection (§1).
const keepAliveMs = 50_000;
const channels = new Map<string, Set<Channel>>();

const send = <K extends keyof ServerEvents>(userId: string, name: K, data: ServerEvents[K]): void => {
  for (const channel of channels.get(userId) ?? [])
    channel.write(`data: ${JSON.stringify({ name, data })}\n\n`);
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

const stream = (c: Context<AppEnv>): Response =>
  streamSSE(c, async (sse) => {
    const { userId, device } = c.var.session;
    const own = channels.get(userId) ?? new Set<Channel>();
    const channel: Channel = { device, write: (text) => void sse.write(text) };
    channels.set(userId, own.add(channel));
    tellPresence(userId, own);
    const keepAlive = setInterval(() => channel.write(": keep-alive\n\n"), keepAliveMs);
    await new Promise<void>((closed) => sse.onAbort(closed));
    clearInterval(keepAlive);
    own.delete(channel);
    tellPresence(userId, own);
    if (own.size === 0) channels.delete(userId);
  });

export const events = { stream, send, sendAll };
