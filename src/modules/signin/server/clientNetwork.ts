// The client's network (RF-US-02, ADR-0043 §5): its IPv4 address, or the first half (/64) of its IPv6 one, which a
// single home or server usually has whole. The live codes per network are capped (computerCodes.ts), and the phone
// is told whether the computer that asked for a code is on its own network. The IP is the host's clientIpOf.

// Its groups, all eight; an IPv4 address written inside (::ffff:192.0.2.7) counts as two.
const groupsOf = (ip: string): string[] => {
  const inHex = ip.toLowerCase().replace(/(\d+)\.(\d+)\.(\d+)\.(\d+)$/, (_, ...bytes: string[]) => {
    const [a = 0, b = 0, c = 0, d = 0] = bytes.slice(0, 4).map(Number);
    return `${(a * 256 + b).toString(16)}:${(c * 256 + d).toString(16)}`;
  });
  const [head = "", tail] = inHex.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const zeros = tail === undefined ? [] : Array<string>(8 - left.length - right.length).fill("0");
  return [...left, ...zeros, ...right].map((group) => group.replace(/^0+(?=.)/, ""));
};

// An IPv4 address that arrived as IPv6 (a server that listens on both) is that IPv4 one: otherwise all of them would be one network.
const mapped = /^0:0:0:0:0:ffff:/;
const bytesOf = (group: string): number[] => {
  const value = Number.parseInt(group, 16);
  return [value >> 8, value & 255];
};

// «2001:db8::7» → «2001:db8:0:0::/64».
const ofIpv6 = (ip: string): string => {
  const groups = groupsOf(ip);
  return mapped.test(groups.join(":"))
    ? groups.slice(6).flatMap(bytesOf).join(".")
    : `${groups.slice(0, 4).join(":")}::/64`;
};

export const clientNetwork = (ip: string): string => (ip.includes(":") ? ofIpv6(ip) : ip);
