// RF-US-34: «¿Quisiste decir nombre@gmail.com?»: the address probably meant when what goes after the «@» is a common
// domain with a slip. Only advice, for any mail field: when in doubt (a domain that may exist) it says nothing.
import { isMistyped } from "./isMistyped";

export interface DomainAdvice {
  address: string;
  // What is typed so far is also the beginning of the right domain («gmail.co»): they may still be typing it.
  isUnfinished: boolean;
}

// The common domains, all of them «.com»; with true, also «.com.ar».
const providers = {
  gmail: false,
  googlemail: false,
  hotmail: true,
  icloud: false,
  live: true,
  outlook: true,
  yahoo: true,
};

const isNearName = (typed: string, name: string): boolean =>
  typed === name || (name !== "live" && typed.charAt(0) === name.charAt(0) && isMistyped(typed, name));

// «live» is an ordinary word: life.com or live.co may be anybody's; live.con, nobody's.
const isNearEnding = (typed: string, name: string): boolean =>
  typed === "com" || (isMistyped(typed, "com") && (name !== "live" || typed.length > 2));

const meantDomain = (domain: string): string | undefined => {
  const country = domain.endsWith(".ar") ? ".ar" : "";
  const [typedName = "", ...rest] = domain.slice(0, domain.length - country.length).split(".");
  const found = Object.entries(providers).find(
    ([name, hasArgentine]) =>
      isNearName(typedName, name) && isNearEnding(rest.join("."), name) && (hasArgentine || !country),
  );
  return found && `${found[0]}.com${country}`;
};

export const domainAdvice = (address: string): DomainAdvice | null => {
  const at = address.lastIndexOf("@") + 1;
  const domain = address.slice(at).trim().toLowerCase();
  const meant = at > 1 ? meantDomain(domain) : undefined;
  if (!meant || meant === domain) return null;
  return { address: address.slice(0, at) + meant, isUnfinished: meant.startsWith(domain) };
};
