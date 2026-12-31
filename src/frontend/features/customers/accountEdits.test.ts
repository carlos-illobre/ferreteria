// The store of Cliente (CU-14, RF-CC-01, RF-CC-06; ADR-0046 «Stores del frontend», ADR-0027 §2): blocking and the
// details, saved at once with «Deshacer», and what fails to save.
import { afterEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import { fieldsOf } from "./accountText";
import { failures, keysOf, loaded, retried } from "./accountTestStore";
import * as api from "./api";

vi.mock("./mocks/api", { spy: true });

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("blocking (RF-CC-06)", () => {
  it("RF-CC-06: blocked from today, saved at once; «Deshacer» unblocks it", async () => {
    const store = await loaded("pc");
    store.toggleBlock();
    expect([store.account.value.customer.isBlocked, store.account.value.blockedSince]).toEqual([
      true,
      "11/12",
    ]);
    expect(lastToast()?.text).toBe("Cliente bloqueado: no puede llevar más a cuenta");
    lastToast()?.onUndo?.();
    expect(store.account.value.customer.isBlocked).toBe(false);
    expect(vi.mocked(api.saveBlocked).mock.calls).toEqual([
      ["pc", true, expect.any(String)],
      ["pc", false, expect.any(String)],
    ]);
  });

  it("RF-CC-06: a blocked one unblocked can buy on account again", async () => {
    const store = await loaded("ve");
    store.toggleBlock();
    expect([store.account.value.blockedSince, lastToast()?.text]).toEqual([
      null,
      "Cliente desbloqueado: puede volver a llevar a cuenta",
    ]);
    store.toggleBlock();
  });

  it.each(failures)(
    "RF-GE-05: not saved (%s), the screen keeps it and «Reintentar» saves it",
    async (kind) => {
      const store = await loaded("pc");
      vi.mocked(api.saveBlocked).mockRejectedValueOnce(httpFailure(kind));
      store.toggleBlock();
      await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo bloquear al cliente"));
      expect(store.account.value.customer.isBlocked).toBe(true);
      await retried();
      expect(api.saveBlocked).toHaveBeenCalledTimes(2);
      store.toggleBlock();
    },
  );

  it("K-2: blocked, but the answer was lost: «Reintentar» asks with the same key, and does not block again over somebody's unblock", async () => {
    const store = await loaded("pc");
    toastSettings.reachOf = () => "unknown";
    vi.mocked(api.saveBlocked).mockRejectedValueOnce(httpFailure("offline"));
    store.toggleBlock();
    await vi.waitFor(() => expect(lastToast()?.failure).toBeDefined());
    await retried();
    toastSettings.reachOf = () => "refused";
    expect(keysOf(vi.mocked(api.saveBlocked).mock.calls).size).toBe(1);
    store.toggleBlock();
  });

  it("RF-GE-05: an unblock not saved says so", async () => {
    const store = await loaded("ve");
    vi.mocked(api.saveBlocked).mockRejectedValueOnce(httpFailure("offline"));
    store.toggleBlock();
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo desbloquear al cliente"));
    store.toggleBlock();
  });
});

describe("the details (RF-CC-01)", () => {
  it("RF-CC-01: saved at once, with new initials and the server's logo; «Deshacer» saves the ones before", async () => {
    const store = await loaded("hg");
    const before = fieldsOf(store.account.value.customer);
    vi.mocked(api.saveCustomerDetails).mockResolvedValueOnce({
      ...store.account.value,
      customer: { ...store.account.value.customer, logoUrl: "/api/files/logo.webp" },
    });
    store.saveDetails({ ...before, name: "Gómez Herrería", logoUrl: "data:image/png;base64,AAAA" });
    expect([store.account.value.customer.name, store.account.value.customer.initials]).toEqual([
      "Gómez Herrería",
      "GH",
    ]);
    await vi.waitFor(() => expect(store.account.value.customer.logoUrl).toBe("/api/files/logo.webp"));
    lastToast()?.onUndo?.();
    expect(store.account.value.customer.name).toBe("Herrería Hermanos Gómez");
    expect(vi.mocked(api.saveCustomerDetails).mock.calls.at(-1)).toEqual(["hg", before, expect.any(String)]);
  });

  it.each(failures)(
    "RF-GE-05: not saved (%s), the screen keeps them and «Reintentar» saves them",
    async (kind) => {
      const store = await loaded("ms");
      vi.mocked(api.saveCustomerDetails).mockRejectedValueOnce(httpFailure(kind));
      store.saveDetails({ ...fieldsOf(store.account.value.customer), description: "Paga con cheque" });
      await vi.waitFor(() =>
        expect(lastToast()?.text).toBe("No se pudieron guardar los datos de «Metalúrgica Sur SRL»"),
      );
      expect(store.account.value.customer.description).toBe("Paga con cheque");
      await retried();
      expect(api.saveCustomerDetails).toHaveBeenCalledTimes(2);
    },
  );
});
