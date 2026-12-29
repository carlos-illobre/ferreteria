// End-to-end tests of Recibos de sueldo: an approved receipt of somebody of the test's own, asked to the server from the page, as its
// screens do: loading it all by hand is payslips.spec.ts's.
import type { Page } from "@playwright/test";
import { agreementId } from "../../src/modules/payslip/shared/agreementId";
import { factoryScale } from "../../src/modules/payslip/shared/scaleContent";
import { allRows } from "../../src/modules/payslip/shared/settledFixtures";
import { settings } from "../../src/modules/payslip/shared/settings";
import { apiVersion } from "../../src/shared/api-version";
import { e2eIssuerToken } from "./e2eSession";
import { signedIn } from "./signedIn";

type Asked = [path: string, body?: unknown];
const ask = <T>(page: Page, ...[path, body]: Asked): Promise<T> =>
  page.evaluate(
    async ({ path, body, version }) => {
      const headers = {
        ...{ "Content-Type": "application/json", "X-Api-Version": version },
        "Idempotency-Key": crypto.randomUUID(),
      };
      const sent = body === undefined ? { headers } : { method: "POST", headers, body: JSON.stringify(body) };
      const answer = await fetch(`/api/payslips/${path}`, sent);
      if (!answer.ok) throw new Error(`${path}: ${await answer.text()}`);
      return answer.json();
    },
    { path, body, version: String(apiVersion) },
  );

interface Saved {
  id: string;
}

const business = {
  ...{ legalName: "Comercio Dos S.R.L.", tradeName: null, taxId: "30-00000002-3" },
  ...{ address: "Calle Inventada 456", paymentPlace: null, firstMonth: "2026-12" },
};
const employee = {
  ...{ file: "002", name: "Prueba, Dora", taxId: "20-00000002-8" },
  ...{ startedOn: "2021-12-01", leftOn: null, email: null },
};

// The agreement's data may already be there, from another file's test.
const settle = async (page: Page, owners: { business: string; employee: string }): Promise<void> => {
  const scale = await ask<{
    version: number | null;
    settings: { setting: string; version: number | null }[];
  }>(page, "scale");
  if (scale.version === null) await ask(page, "scale", { seen: null, content: factoryScale });
  const known = new Set(
    scale.settings.filter(({ version }) => version !== null).map(({ setting }) => setting),
  );
  for (const { setting, from, until, content } of allRows.filter((row) => !known.has(row.setting))) {
    const ownerId = { ...owners, agreement: agreementId }[settings[setting].owner];
    await ask(page, "setting", { ownerId, setting, from, seen: null, content, ...(until && { until }) });
  }
};

export const openApproved = async (page: Page): Promise<void> => {
  await signedIn(page, "/payslips", e2eIssuerToken);
  const { id: businessId } = await ask<Saved>(page, "business", { id: null, seen: null, data: business });
  const data = { ...employee, businessId };
  const { id: employeeId } = await ask<Saved>(page, "employee", { id: null, seen: null, data });
  await settle(page, { business: businessId, employee: employeeId });
  const { ids } = await ask<{ ids: string[] }>(page, "receipts/make", { month: "2026-12", employeeId });
  const id = String(ids[0]);
  // December waits for its yearly bonus (RF-RS-15).
  await ask(page, "receipt/amounts", { id, seen: 1, amounts: { bonus: 0 } });
  await ask(page, "receipt/review", { id, seen: 2 });
  await ask(page, "receipt/approve", { id, seen: 3 });
  await page.goto(`/payslip/${id}`);
};

// Dora's address, from the page.
export const setMail = async (page: Page, email: string): Promise<void> => {
  const { employees } = await ask<{ employees: { id: string; version: number; file: string }[] }>(
    page,
    "people",
  );
  const dora = employees.find(({ file }) => file === employee.file);
  if (!dora) throw new Error("Dora is not there.");
  await ask(page, "email", { id: dora.id, seen: dora.version, email });
};
