// The device's measures of the RNF-20 assumptions (ADR-0024 §3–4): samples kept in memory and sent inside the
// next request, in an X-Metrics header under 200 bytes («c=cellular;time.save=320;uptime.window=60000»), never
// in a request of their own. While the server does not answer, the outage grows; the first request that gets an
// answer carries it.
const maxBytes = 200;
const pending: [string, number][] = [];
// When requests started failing; null while the server answers.
let downSince: number | null = null;

// navigator.connection is not in the DOM types: only some browsers have it.
const connection = (): string => {
  const { connection: info } = navigator as { connection?: { type?: string } };
  return info?.type ? `c=${info.type}` : "";
};

const serialize = (samples: [string, number][]): string => {
  const byName = new Map<string, number[]>();
  for (const [name, value] of samples) byName.set(name, [...(byName.get(name) ?? []), value]);
  return [connection(), ...[...byName].map(([name, values]) => `${name}=${values.join(",")}`)]
    .filter(Boolean)
    .join(";");
};

export const httpMetrics = {
  // A sample of an RNF-20 indicator measured on the device, in whole milliseconds.
  add: (name: string, value: number): void => void pending.push([name, Math.round(value)]),
  // The header for the request about to go: as many samples as fit; the rest wait for the next one.
  header: (now: number): string => {
    const outage: [string, number][] = downSince === null ? [] : [["uptime.window", now - downSince]];
    let taken = 0;
    while (
      taken < pending.length &&
      serialize([...outage, ...pending.slice(0, taken + 1)]).length <= maxBytes
    )
      taken += 1;
    return serialize([...outage, ...pending.splice(0, taken)]);
  },
  // The server did not answer (no network, or the proxy in front of it could not reach it).
  failed: (now: number): void => {
    downSince ??= now;
  },
  answered: (): void => {
    downSince = null;
  },
};
