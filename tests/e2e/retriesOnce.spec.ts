// ADR-0028 §6 RF-GE-02 RF-EM-01: «Reintentar» after the answer was lost, on the real server: what had arrived is not done again.
import { expect, test } from "@playwright/test";
import { signedIn } from "./signedIn";

test("RF-EM-01: un reporte que llegó, pero sin respuesta, no se manda dos veces con «Reintentar»", async ({
  page,
}) => {
  const text = "El botón de imprimir no hace nada en la prueba de reintento";
  await signedIn(page, "/settings");
  await page.getByText("Cómo se ve").waitFor();
  const send = "**/api/feedback/send";
  await page.route(send, async (route) => {
    await route.fetch();
    await route.abort("connectionreset");
  });
  await page.getByRole("button", { name: "Reportar un error o una mejora" }).click();
  const report = page.getByRole("dialog", { name: "Reportar un error o una mejora" });
  await report.getByLabel("Qué pasó").fill(text);
  await report.getByRole("button", { name: "Mandar" }).click();
  const notice = page.getByRole("alert").filter({ hasText: "el reporte" });
  await notice.waitFor();
  await page.unroute(send);
  const again = page.waitForResponse(send);
  await notice.getByRole("button", { name: "Reintentar" }).click();
  expect((await again).status()).toBe(200);
  const reports = (await (await page.request.get("/api/feedback/feedback")).json()) as { message: string }[];
  expect(reports.filter(({ message }) => message === text)).toHaveLength(1);
});
