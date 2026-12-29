// The HTTP client (ADR-0028): a file the server makes, instead of JSON.
import { afterEach, expect, it, vi } from "vitest";
import { http } from "./http";

afterEach(() => vi.unstubAllGlobals());

it("RF-RS-43: a file comes as it is, and its refusal as any other", async () => {
  const refusal = { code: "payslip_not_found", message: "It is not there." };
  const answers = [
    new Response("%PDF-", { headers: { "Content-Type": "application/pdf" } }),
    Response.json(refusal, { status: 404 }),
  ];
  vi.stubGlobal("fetch", async () => answers.shift());
  const file = await http.getFile("/api/payslips/receipt/1/pdf");
  expect([file.type, await file.text()]).toEqual(["application/pdf", "%PDF-"]);
  await expect(http.getFile("/api/payslips/receipt/2/pdf")).rejects.toMatchObject({
    ...{ kind: "loadFailed", code: "payslip_not_found" },
  });
});
