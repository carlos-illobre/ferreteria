// CU-26 ADR-0063 (/recibo): the page an employee opens on their phone: linking it, opening a receipt, and what it says when something does not serve.
import { test } from "@playwright/test";
import { open } from "./open";
import { shot } from "./shot";

const page = "/recibo.html";

for (const mode of ["light", "dark"] as const)
  test(`linking the phone, ${mode}`, async ({ page: phone }) => {
    await open(phone, `${page}#vincular=codigo`, { ready: "Ana Ejemplo", mode });
    await shot(phone, "receipt-page-link");
  });

test("linked, and a code that no longer serves", async ({ page: phone }) => {
  await open(phone, `${page}#vincular=codigo`, { ready: "Ana Ejemplo" });
  await phone.getByRole("button", { name: "Vincular este celular" }).click();
  await phone.getByText("Este celular quedó vinculado.").waitFor();
  await shot(phone, "receipt-page-linked");
  await phone.goto("about:blank");
  await open(phone, `${page}#vincular=vencido`, { ready: "Ese código ya no sirve" });
  await shot(phone, "receipt-page-code-gone");
});

test("a receipt, before and after the fingerprint", async ({ page: phone }) => {
  await open(phone, `${page}#enlace`, { ready: "Ver mi recibo" });
  await shot(phone, "receipt-page-closed");
  await phone.getByRole("button", { name: "Ver mi recibo" }).click();
  await phone.getByRole("img", { name: "Tu recibo de sueldo" }).waitFor();
  await shot(phone, "receipt-page-open");
});

test("a link that does not open", async ({ page: phone }) => {
  await open(phone, `${page}#vencido`, { ready: "Ver mi recibo" });
  await phone.getByRole("button", { name: "Ver mi recibo" }).click();
  await phone.getByText(/^No se pudo abrir/).waitFor();
  await shot(phone, "receipt-page-refused");
});
