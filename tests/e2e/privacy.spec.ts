// RF-US-13: Privacidad is public: it opens without a session (no trip to Ingreso), the server answers it like any
// screen, it gives the contact of the server's CONTACT_EMAIL, and Ingreso links to it. It says where the backups
// go and how long they stay, with CU-20's approved text word for word (ADR-0048 §15, RF-CF-15), and what the activity
// log keeps, with CU-21's approved text word for word (RF-AU-14, ADR-0050 §8).
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

// CU-20 «Texto para Privacidad»: the quoted paragraph, joined into one line.
const backupsText = (): string => {
  const doc = readFileSync(
    new URL("../../docs/casos-de-uso/CU-20-copias-de-seguridad.md", import.meta.url),
    "utf8",
  );
  const section = doc.split("## Texto para Privacidad")[1]?.split("\n## ")[0] ?? "";
  const quote = section
    .split("\n")
    .filter((line) => line.startsWith(">"))
    .map((line) => line.replace(/^>\s?/, ""))
    .join(" ");
  return quote.replace(/^«/, "").replace(/»$/, "");
};

// CU-21 «Privacidad: texto …»: its title, its paragraph and each item, as the page shows them (no bold marks).
const activityText = (): string[] => {
  const doc = readFileSync(new URL("../../docs/casos-de-uso/CU-21-auditoria.md", import.meta.url), "utf8");
  const section = doc.split("## Privacidad: texto")[1]?.split("\n## ")[0] ?? "";
  const quote = section
    .split("\n")
    .filter((line) => line.startsWith(">"))
    .map((line) => line.replace(/^>\s?/, ""))
    .join("\n");
  return quote
    .split(/\n(?=- |\n)/)
    .map((part) => part.replace(/^- /, "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim())
    .filter(Boolean);
};

const showsActivityText = async (page: Page): Promise<void> => {
  await page.goto("/privacidad");
  const [lead = "", ...items] = activityText();
  const [title = "", paragraph = ""] = lead.split(/(?<=^[^.]+\.) /);
  expect([title, items.length]).toEqual(["Registro de actividad.", 2]);
  await expect(page.getByRole("heading", { name: title.replace(/\.$/, ""), level: 2 })).toBeVisible();
  for (const text of [paragraph, ...items]) await expect(page.getByText(text, { exact: true })).toBeVisible();
};

// RF-US-13: what is deleted with an account taken away, as the requirement quotes it.
const removedAccountText = (): string => {
  const doc = readFileSync(new URL("../../docs/requerimientos/usuarios.md", import.meta.url), "utf8");
  return (/texto aprobado: «([^»]+)»/.exec(doc)?.[1] ?? "").replace(/\s+/g, " ");
};

const showsBackupsText = async (page: Page): Promise<void> => {
  await page.goto("/privacidad");
  const text = backupsText();
  expect(text).toContain("Google Drive");
  await expect(page.getByText(text, { exact: true })).toBeVisible();
};

test("RF-US-13: /privacidad se abre sin sesión, con el contacto del servidor", async ({ page }) => {
  const response = await page.goto("/privacidad");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Privacidad", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "consultas@ejemplo.com" })).toHaveAttribute(
    "href",
    "mailto:consultas@ejemplo.com",
  );
  // Nothing sends it to Ingreso once the session is found missing.
  await page.waitForLoadState("networkidle");
  await expect(page).toHaveURL(/\/privacidad$/);
  await page.getByRole("link", { name: "Volver al ingreso" }).click();
  await expect(page.getByText("Entrá con tu celular")).toBeVisible();
  // Ingreso is the site's address.
  expect(new URL(page.url()).pathname).toBe("/");
});

test("RF-US-13: el enlace «Privacidad» del ingreso lleva a la página", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Privacidad" }).click();
  await expect(page).toHaveURL(/\/privacidad$/);
  await expect(page.getByText("Última actualización:")).toBeVisible();
  // RNF-29: what stays in the browser, word for word.
  await expect(
    page.getByText(
      "Cuando salís, en este navegador quedan tus preferencias, si el celular tiene tu huella registrada y unas marcas internas, para reconocer si después entra otra persona. No muestran tu nombre ni tu correo, y no alcanzan para entrar.",
    ),
  ).toBeVisible();
});

test("RF-US-13 CU-01: dice qué se borra al quitar una cuenta, con el texto aprobado", async ({ page }) => {
  await page.goto("/privacidad");
  expect(removedAccountText()).toContain("sus atajos");
  await expect(page.getByText(removedAccountText())).toBeVisible();
});

test("RF-US-13 CU-20: dice dónde van las copias de seguridad y cuánto se guardan, con el texto aprobado", async ({
  page,
}) => {
  await showsBackupsText(page);
});

test("RF-US-13 RF-AU-14 CU-21: dice qué guarda el registro de actividad, con el texto aprobado", async ({
  page,
}) => {
  await showsActivityText(page);
});

test.describe("en el celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("RF-US-13 CU-20: dice dónde van las copias de seguridad, con el texto aprobado", async ({ page }) => {
    await showsBackupsText(page);
  });

  test("RF-US-13 RF-AU-14 CU-21: dice qué guarda el registro de actividad, con el texto aprobado", async ({
    page,
  }) => {
    await showsActivityText(page);
  });

  test("RF-US-13: «Privacidad» está al final de «Conocer más»", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Conocer más" }).click();
    await page.getByRole("link", { name: "Privacidad" }).click();
    await expect(page).toHaveURL(/\/privacidad$/);
  });
});
