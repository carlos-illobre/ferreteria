// ADR-0028 §6 RF-GE-02 RF-GE-05: «Reintentar» never does an action twice: a try whose answer was lost and the next one are, for
// the server, the same action (the same key and the same data). Each action that offers it, one by one; that no other is left
// out, everyActionKeyed.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { reachOf } from "@lib/http/reachOf";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import { accessActions } from "@features/admin/accessActions";
import * as admin from "@features/admin/api";
import { createAdmin } from "@features/admin/createAdmin";
import { byId, loaded as anomalies } from "@features/anomalies/anomaliesTestStore";
import * as anomaliesApi from "@features/anomalies/api";
import { askOrRetry, type ParserAnomaly } from "@features/anomalies/parserRequestActions";
import * as backup from "@features/backup/api";
import { backupActions } from "@features/backup/backupActions";
import { createBackup } from "@features/backup/createBackup";
import { backupMockData } from "@features/backup/mocks/backupMockData";
import * as lists from "@features/lists/api";
import { file, loaded as loadedLists, question } from "@features/lists/listsTestStore";
import * as orders from "@features/orders/api";
import { loadedOrder, loadedOrders, muteSaves } from "@features/orders/ordersTestStore";
import * as roles from "@features/roles/api";
import { createRoles } from "@features/roles/createRoles";
import { roleActions } from "@features/roles/roleActions";
import * as secrets from "@features/secrets/api";
import { asking, loaded as loadedSecrets } from "@features/secrets/secretsTestStore";

vi.mock("@features/admin/mocks/api", { spy: true });
vi.mock("@features/anomalies/mocks/api", { spy: true });
vi.mock("@features/backup/mocks/api", { spy: true });
vi.mock("@features/lists/mocks/api", { spy: true });
vi.mock("@features/orders/mocks/api", { spy: true });
vi.mock("@features/roles/mocks/api", { spy: true });
vi.mock("@features/secrets/mocks/api", { spy: true });

const settled = (): Promise<unknown> => vi.waitFor(() => expect(lastToast()?.failure).toBeDefined());
const retry = async (): Promise<void> => {
  await settled();
  await lastToast()?.failure?.onRetry();
};

const loadedAdmin = async (): Promise<ReturnType<typeof accessActions>> =>
  accessActions(createAdmin(await admin.getAdminData()));
const loadedBackup = (): ReturnType<typeof backupActions> =>
  backupActions(createBackup(backupMockData.default(), null));

// Each action, by its name on screen: what sends it, and how the person does it.
const actions: Record<string, [() => unknown, () => unknown]> = {
  "autorizar una cuenta": [
    () => admin.addUser,
    async () => (await loadedAdmin()).addUser("nuevo@ejemplo.com"),
  ],
  "sacar una cuenta": [
    () => admin.removeUser,
    async () => (await loadedAdmin()).removeUser("usuario2@ejemplo.com"),
  ],
  "sumar una categoría": [() => admin.addCategory, async () => (await loadedAdmin()).addCategory("Seguros")],
  "sacar una categoría": [
    () => admin.removeCategory,
    async () => (await loadedAdmin()).removeCategory("Sueldos"),
  ],
  "hacer una copia ahora": [() => backup.saveCopyNow, () => loadedBackup().copyNow()],
  "desconectar Google Drive": [() => backup.deleteDrive, () => loadedBackup().disconnect()],
  "guardar un rol": [
    () => roles.saveRole,
    async () => {
      const store = createRoles(await roles.getRolesData());
      const act = roleActions(store);
      act.startNew();
      act.setName("Reposición de los sábados");
      await act.save();
    },
  ],
  "borrar un rol": [
    () => roles.deleteRole,
    async () => {
      const store = createRoles(await roles.getRolesData());
      store.deleting.value = store.roles.value.at(-1) ?? null;
      await roleActions(store).confirmDelete();
    },
  ],
  "borrar una clave": [() => secrets.deleteSecret, async () => (await asking("delete")).remove()],
  "guardar el proyecto de GitHub": [
    () => secrets.saveIssuesRepo,
    () => loadedSecrets().saveRepo("ejemplo/pedidos"),
  ],
  "cancelar un pedido": [() => orders.saveStatus, async () => (await loadedOrder("P-0043")).cancel()],
  "marcar un pedido como enviado": [() => orders.saveSent, async () => (await loadedOrder()).markSent()],
  "empezar un pedido": [() => orders.saveNewOrder, async () => (await loadedOrders()).openFor("3GE", false)],
  "importar una planilla": [() => lists.importSheet, async () => (await loadedLists()).startImport(file)],
  "contestar si incluye IVA": [
    () => lists.saveVatAnswer,
    async () => {
      const store = await loadedLists();
      store.vatQuestion.value = question;
      await store.confirmVat();
    },
  ],
  "pedir el lector nuevo": [
    () => anomaliesApi.askParser,
    async () => {
      const store = await anomalies();
      await askOrRetry(store, byId(store, "a2") as ParserAnomaly);
    },
  ],
};

beforeEach(() => {
  toastSettings.reachOf = reachOf;
  muteSaves();
});
afterEach(() => {
  toastSettings.reachOf = () => "refused";
  toastList.value = [];
  vi.clearAllMocks();
});

describe("«Reintentar» does it once", () => {
  it.each(Object.entries(actions))("ADR-0028 §6: %s", async (_name, [sender, act]) => {
    const send = sender() as Mock;
    send.mockRejectedValueOnce(httpFailure("offline"));
    await act();
    await retry();
    const [first, second] = send.mock.calls;
    expect(first?.at(-1)).toMatch(/^[0-9a-f-]{36}$/);
    expect(second).toEqual(first);
  });

  it("ADR-0028 §6: refused by the server it was not done: the next try is another, or it would hear the same no for ever", async () => {
    const send = vi.mocked(backup.saveCopyNow);
    send.mockRejectedValueOnce(
      new HttpError({ kind: "saveFailed", status: 500, code: null, message: "refused" }),
    );
    await loadedBackup().copyNow();
    await retry();
    const [[first], [second]] = send.mock.calls as [[string], [string]];
    expect(second).not.toBe(first);
  });
});
