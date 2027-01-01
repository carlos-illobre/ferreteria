// RF-GE-10 ADR-0034 §1: whoever checks the photos for the AI test deletes them, on the real backend; the photos are invented, put in the
// server's answer.
import { expect, test } from "@playwright/test";
import { signedIn } from "./signedIn";

test("RF-GE-10: borrar las fotos de ejemplo pregunta antes, y al borrarlas se va su tarjeta", async ({
  page,
}) => {
  await page.route("**/api/admin/admin", async (route) => {
    const response = await route.fetch();
    const example = {
      id: "inventada",
      photo: "/icon-192.png",
      title: "Remito 1",
      facts: [["Renglones", "3"]],
    };
    const aiExamples = [{ name: "Remitos", examples: [example] }];
    await route.fulfill({ response, json: { ...((await response.json()) as object), aiExamples } });
  });
  await signedIn(page, "/admin");
  let asked = 0;
  page.on("request", (request) => (asked += Number(request.url().endsWith("/api/reading/deleteExamples"))));
  await page.getByRole("button", { name: "Revisar las fotos" }).click();
  const remove = page.getByRole("button", { name: "Borrar las fotos de ejemplo" });
  const question = page.getByRole("dialog", { name: "¿Borrar las fotos de ejemplo?" });
  await remove.click();
  await question.getByRole("button", { name: "Volver" }).click();
  await expect(question).toBeHidden();
  expect(asked).toBe(0);
  await remove.click();
  const isDeleted = page.waitForResponse(
    (one) => one.url().endsWith("/api/reading/deleteExamples") && one.ok(),
  );
  await question.getByRole("button", { name: "Borrar las fotos" }).click();
  await isDeleted;
  await expect(page.getByText("Se borraron las fotos de ejemplo")).toBeVisible();
  await expect(page.getByRole("button", { name: "Revisar las fotos" })).toHaveCount(0);
  await expect(remove).toHaveCount(0);
});
