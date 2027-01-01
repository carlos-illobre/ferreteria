// ADR-0034 §2: the AI that reads the photos, chosen and with an invented key, on the installation without the invented reader: what the key
// says is how the AI answers (server.mjs). With a token, signed in first on Ventas del día; a null key is deleted.
import { expect, type Page } from "@playwright/test";
import { apiVersion } from "../../src/shared/api-version";
import { signedIn } from "./signedIn";

export const postAs = async (page: Page, path: string, body: unknown): Promise<void> => {
  const status = await page.evaluate(
    async ({ to, sent, version }) => {
      const headers = {
        ...{ "Content-Type": "application/json", "X-Api-Version": version },
        "Idempotency-Key": crypto.randomUUID(),
      };
      return (await fetch(to, { method: "POST", headers, body: JSON.stringify(sent) })).status;
    },
    { to: path, sent: body, version: String(apiVersion) },
  );
  expect(status).toBe(200);
};

const secret = "photoGeminiKey";

export const useAiKey = async (
  page: Page,
  { key, token }: { key: string | null; token?: string },
): Promise<void> => {
  if (token) await signedIn(page, "/sales", token);
  if (key === null) return postAs(page, "/api/secrets/delete", { secret });
  await postAs(page, "/api/secrets/save", { secret, value: key });
  await postAs(page, "/api/secrets/model", { model: "gemini-3.5-flash-lite" });
  // The page was told at its start whether the photos are read.
  if (token) await page.goto("/sales");
};
