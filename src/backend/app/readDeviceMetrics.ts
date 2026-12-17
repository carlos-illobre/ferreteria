// The device's samples that come inside a request (ADR-0024 §4), in its X-Metrics header:
// «c=cellular;time.save=320,410;uptime.window=60000». Only the RNF-20 names the device measures and whole
// milliseconds are kept; anything else is dropped, it is only a measurement.
const deviceNames = new Set([
  "time.search",
  "time.screenOpen",
  "time.save",
  "time.appStart",
  "uptime.window",
]);

export interface DeviceMetrics {
  // navigator.connection.type, when the browser tells it («cellular», «wifi»…).
  connection: string;
  samples: [string, number][];
}

export const readDeviceMetrics = (header = ""): DeviceMetrics => {
  const params = new URLSearchParams(header.replaceAll(";", "&"));
  const samples = [...params]
    .filter(([name]) => deviceNames.has(name))
    .flatMap(([name, values]) =>
      values
        .split(",")
        .filter((value) => /^\d+$/.test(value))
        .map((value): [string, number] => [name, Number(value)]),
    );
  return { connection: params.get("c") ?? "", samples };
};
