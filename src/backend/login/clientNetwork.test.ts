// The client's network for the live codes per network (RF-US-02, ADR-0043 §5): the address Caddy wrote last on its
// socket, or the /64 of an IPv6 one, however it is written.
import type { Context } from "hono";
import { expect, it } from "vitest";
import type { AppEnv } from "@backend/app/appEnv";
import { clientNetwork } from "./clientNetwork";

const from = (forwarded: string | undefined): Context<AppEnv> =>
  ({ env: { peer: { via: "socket" } }, req: { header: () => forwarded } }) as unknown as Context<AppEnv>;

it.each([
  ["192.0.2.7", "192.0.2.7"],
  ["203.0.113.1, 198.51.100.4", "198.51.100.4"],
  ["2001:db8:5:7::1", "2001:db8:5:7::/64"],
  ["2001:0DB8:0005:0007:aa:bb:cc:dd", "2001:db8:5:7::/64"],
  ["2001:db8::7", "2001:db8:0:0::/64"],
  ["::1", "0:0:0:0::/64"],
  [undefined, "local"],
])("ADR-0043 §5: %s is the network %s", (forwarded, network) => {
  expect(clientNetwork(from(forwarded))).toBe(network);
});
