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
    shots: [],
  } as never;
  vi.mocked(feedback.sendReport).mockRejectedValueOnce(httpFailure("offline"));
  await expect(reportSend.of(draft)()).rejects.toThrow();
  await reportSend.of({ ...(draft as object) } as never)();
  reportSend.done();
  await reportSend.of(draft)();
  const keys = vi.mocked(feedback.sendReport).mock.calls.map(([, key]) => key);
  expect([keys[0] === keys[1], keys[1] === keys[2]]).toEqual([true, false]);
});
