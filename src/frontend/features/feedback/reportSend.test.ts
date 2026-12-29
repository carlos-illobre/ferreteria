// RF-EM-01 ADR-0028 §6: a report is never sent twice.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { reachOf } from "@lib/http/reachOf";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import * as feedback from "./api";
import { reportSend } from "./reportSend";

vi.mock("./mocks/api", { spy: true });

beforeEach(() => (toastSettings.reachOf = reachOf));
afterEach(() => (toastSettings.reachOf = () => "refused"));

it("RF-EM-01: mandar un reporte, from «Reintentar» or «Mandar» again; the same words later are another", async () => {
  const draft = {
    kind: "error",
    message: "No abre",
    from: "Vender",
    fromPath: "/sell",
    shots: [{ name: "captura.png", image: new Blob(["x"]) }],
  } as never;
  vi.mocked(feedback.sendReport).mockRejectedValueOnce(httpFailure("offline"));
  await expect(reportSend.of(draft)()).rejects.toThrow();
  await reportSend.of({ ...(draft as object) } as never)();
  reportSend.done();
  await reportSend.of(draft)();
  await reportSend.of({ ...(draft as object), shots: [] } as never)();
  const keys = vi.mocked(feedback.sendReport).mock.calls.map(([, key]) => key);
  expect(keys[1]).toBe(keys[0]);
  // Another report, and one without the capture.
  expect(new Set(keys).size).toBe(3);
});
