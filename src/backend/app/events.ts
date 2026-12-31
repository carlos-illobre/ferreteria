// Server to device (ADR-0030): GET /api/events opens one channel per session while the screen is visible;
// send() reaches every open channel of the same user and nobody else's; sendAll() every open channel (ADR-0029
// §3, «el catálogo cambió»). The channels live in this process's memory (§5): one sent during a deploy may be
// lost. Presence (§3): each open or close tells the user's channels whether a phone and a computer are connected.
// A channel lives only as long as its session (ADR-0043 §4): «Salir» and quitar un correo close it at once (close());
// each keep-alive checks the session again, so a phone locked at 23:59 or a session that expired closes it too.
// An account taken away hears it on the channel (RF-US-31): EventSource cannot read the code of a 401.
// An event that asks for a permission (eventPermissions) reaches a user only if they hold it when it is sent, read
// then and not when the channel opened (ADR-0047 §4, RF-US-24); send() resolves once it went, or did not. What fails
// on the channel is logged and goes to Anomalías (RF-AN-05); the channel stays open.
import type { Context } from "hono";
import { streamSSE } from "hono/streaming";
import { permissionsOf } from "@modules/access/server/permissionsOf";
import { canAny } from "@modules/access/shared/can";
import type { PermissionId } from "@modules/access/shared/types";
import type { ServerEvents } from "@shared/events/types";
import { accessSetup } from "./access";
import type { AppEnv } from "./appEnv";
import { permissionsOfEvent } from "./eventPermissions";
import { recordFailure } from "./recordFailure";
import { signin } from "./signin";

interface Channel {
  device: AppEnv["Variables"]["session"]["device"];
  // The hash of the session's token: «Salir» closes only that device's channel.
  sessionHash: string;
  write: (text: string) => void;
  close: () => void;
  // The user's permissions as they are now.
  permissions: () => Promise<ReadonlySet<PermissionId>>;
  failed: (error: unknown) => Promise<void>;
}

// Without traffic the mobile network or a proxy drops an idle connection (§1).
const keepAliveMs = 50_000;
const channels = new Map<string, Set<Channel>>();

const eventText = <K extends keyof ServerEvents>(name: K, data: ServerEvents[K]): string =>
  `data: ${JSON.stringify({ name, data })}\n\n`;

// A failure reading the permissions is told: nobody waits for an event, and the event does not go.
const send = async <K extends keyof ServerEvents>(
  userId: string,
  name: K,
  data: ServerEvents[K],
): Promise<void> => {
  const own = [...(channels.get(userId) ?? [])];
  const [first] = own;
  if (!first) return;
  const needed = permissionsOfEvent(name, data);
  // Written once for all of them: a photo is hundreds of KB (RF-GE-19).
  const deliver = (): void => {
    const text = eventText(name, data);
    own.forEach((channel) => channel.write(text));
  };
  if (needed.length === 0) return deliver();
  await first.permissions().then((permissions) => {
    if (canAny(permissions, needed)) deliver();
  }, first.failed);
};

const sendAll = async <K extends keyof ServerEvents>(name: K, data: ServerEvents[K]): Promise<void> => {
  await Promise.all([...channels.keys()].map((userId) => send(userId, name, data)));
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
  if (await signin.findSession(c)) channel.write(": keep-alive\n\n");
  else channel.close();
};

const channelFailed =
  (c: Context<AppEnv>) =>
  (error: unknown): Promise<void> => {
    console.error(error);
    return recordFailure(c.var, { where: "canal de eventos", error });
  };

const stream = (c: Context<AppEnv>): Response =>
  streamSSE(c, async (sse) => {
    const { userId, device } = c.var.session;
    const own = channels.get(userId) ?? new Set<Channel>();
    const sessionHash = signin.tokenHashOf(c);
    const write = (text: string): void => void sse.write(text);
    const permissions = (): Promise<ReadonlySet<PermissionId>> =>
      permissionsOf(c.var.db, userId, accessSetup);
    const failed = channelFailed(c);
    const channel: Channel = { device, sessionHash, write, close: () => sse.abort(), permissions, failed };
    const ended = new Promise<void>((resolve) => sse.onAbort(resolve));
    channels.set(userId, own.add(channel));
    tellPresence(userId, own);
    const timer = setInterval(() => void keepAlive(c, channel).catch(failed), keepAliveMs);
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
