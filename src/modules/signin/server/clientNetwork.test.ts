// The client's network for the live codes per network (RF-US-02, ADR-0043 §5): the host's client IP as it is, or the
// /64 of an IPv6 one, however it is written.
import { expect, it } from "vitest";
import { clientNetwork } from "./clientNetwork";

it.each([
  ["192.0.2.7", "192.0.2.7"],
  ["198.51.100.4", "198.51.100.4"],
  ["2001:db8:5:7::1", "2001:db8:5:7::/64"],
  ["2001:0DB8:0005:0007:aa:bb:cc:dd", "2001:db8:5:7::/64"],
  ["2001:db8::7", "2001:db8:0:0::/64"],
  ["::1", "0:0:0:0::/64"],
  ["::ffff:192.0.2.7", "192.0.2.7"],
  ["::FFFF:198.51.100.4", "198.51.100.4"],
  ["::ffff:c000:207", "192.0.2.7"],
  ["0:0:0:0:0:ffff:192.0.2.7", "192.0.2.7"],
  ["2001:db8::ffff:c000:207", "2001:db8:0:0::/64"],
  ["local", "local"],
])("ADR-0043 §5: %s is the network %s", (ip, network) => {
  expect(clientNetwork(ip)).toBe(network);
});
