// The client's network (RF-US-02, ADR-0043 §5): its IPv4 address, or the first half (/64) of its IPv6 one, which a
// single home or server usually has whole. The live codes per network are capped (computerCodes.ts), and the phone
// is told whether the computer that asked for a code is on its own network.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { clientIp } from "@backend/app/clientIp";

// «2001:db8::7» → «2001:db8:0:0::/64».
const prefix64 = (ip: string): string => {
  const [head = "", tail] = ip.toLowerCase().split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const zeros = tail === undefined ? [] : Array<string>(8 - left.length - right.length).fill("0");
  const groups = [...left, ...zeros, ...right].slice(0, 4);
  return `${groups.map((group) => group.replace(/^0+(?=.)/, "")).join(":")}::/64`;
};

export const clientNetwork = (c: Context<AppEnv>): string => {
  const ip = clientIp(c);
  return ip.includes(":") ? prefix64(ip) : ip;
};
