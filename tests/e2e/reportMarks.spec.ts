// CU-17 RF-EM-04, ADR-0038: a report's capture is marked, and what the server gets is that same picture with the mark where it was drawn;
// nothing the site's Content-Security-Policy blocks. How it is drawn: markPicture.spec.ts.
import { expect, test } from "@playwright/test";
import { markSteps } from "./markSteps";
import { signedIn } from "./signedIn";

const { report, big, button, colorsAt, penIn } = markSteps;

test("RF-EM-04: la captura marcada llega al servidor con la marca donde se dibujó, y el reporte queda como estaba", async ({
  page,
}) => {
  const message = `Este total está mal ${test.info().repeatEachIndex + 1}`;
  const blocked: string[] = [];
  page.on("console", (said) => {
    if (/Content Security Policy/.test(said.text())) blocked.push(said.text());
  });
  await signedIn(page, "/customers");
  await page.getByPlaceholder("Buscá un cliente por nombre").waitFor();
  await markSteps.openReport(page);
  await report(page).getByLabel("Qué pasó").fill(message);
  const capture = report(page).locator("figure img").first();
  const size = await markSteps.sizeOf(capture);
  const [from, to] = [
    { x: 300, y: 600 },
    { x: 1000, y: 600 },
  ];
  expect(await penIn(capture, { x: 300, y: 590 }, { x: 1000, y: 610 })).toBe(0);
  await markSteps.openBig(page, /captura «Clientes»/);
  await markSteps.drag(page, from, to);
  await button(page, "Listo").click();
  await expect(big(page)).toHaveCount(0);
  await expect(report(page).getByLabel("Qué pasó")).toHaveValue(message);

  const uploaded = page.waitForResponse("**/api/feedback/shot");
  await report(page).getByRole("button", { name: "Mandar" }).click();
  const { file } = (await (await uploaded).json()) as { file: string };
  await expect(page.getByText("Se mandó el error. Gracias por avisar")).toBeVisible();

  await page.goto("/feedback");
  await page.getByRole("button", { name: new RegExp(`^${message}\\b`) }).click();
  const kept = page.locator("aside figure img");
  await expect(kept).toHaveAttribute("src", new RegExp(file));
  expect(await markSteps.sizeOf(kept)).toEqual(size);
  const along = [310, 500, 700, 990].map((x) => ({ x, y: 600 }));
  expect(await colorsAt(kept, along)).toEqual(along.map(() => "pen"));
  expect(await penIn(kept, { x: 300, y: 560 }, { x: 1000, y: 590 })).toBe(0);
  expect(blocked).toEqual([]);
});
