// ADR-0068 §4: who may say, in X-Forwarded-For, which address a request comes from: TRUSTED_PROXIES, addresses or networks
// separated by commas (10.0.0.2, 172.17.0.0/16). None by default. One that is not an address stops the start: read as nothing,
// every client would count as one.
import { BlockList, isIP } from "node:net";

export type IsTrustedProxy = (address: string) => boolean;

const typeOf = (address: string): "ipv4" | "ipv6" => (isIP(address) === 6 ? "ipv6" : "ipv4");

const add = (list: BlockList, entry: string): void => {
  const [address = "", prefix] = entry.split("/");
  try {
    if (prefix === undefined) list.addAddress(address, typeOf(address));
    else list.addSubnet(address, Number(prefix || Number.NaN), typeOf(address));
  } catch {
    throw new Error(`TRUSTED_PROXIES: «${entry}» is neither an address nor a network.`);
  }
};

export const trustedProxies = (text: string): IsTrustedProxy => {
  const list = new BlockList();
  for (const entry of text.split(",").map((part) => part.trim())) if (entry) add(list, entry);
  return (address) => isIP(address) !== 0 && list.check(address, typeOf(address));
};
