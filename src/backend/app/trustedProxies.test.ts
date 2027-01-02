// ADR-0068 §4: TRUSTED_PROXIES, the addresses and networks whose X-Forwarded-For is believed.
import { expect, it } from "vitest";
import { trustedProxies } from "./trustedProxies";

it.each([
  ["", "127.0.0.1", false],
  ["127.0.0.1", "127.0.0.1", true],
  ["127.0.0.1", "::ffff:127.0.0.1", true],
  ["127.0.0.1", "127.0.0.2", false],
  [" 10.0.0.2 , 172.17.0.0/16,", "172.17.9.9", true],
  ["172.17.0.0/16", "172.18.0.1", false],
  ["2001:db8::1", "2001:db8::1", true],
  ["2001:db8::1", "2001:db8::2", false],
  ["2001:db8::/32", "2001:db8:5::2", true],
  ["0.0.0.0/0", "local", false],
])("ADR-0068 §4: with «%s», %s is trusted: %s", (text, address, isTrusted) => {
  expect(trustedProxies(text)(address)).toBe(isTrusted);
});

it.each(["caddy", "10.0.0.0/33", "10.0.0.0/", "10.0.0.0/x", "10.0.0"])(
  "ADR-0068 §4: «%s» stops the start and says it",
  (text) => {
    expect(() => trustedProxies(text)).toThrow(`TRUSTED_PROXIES: «${text}»`);
  },
);
