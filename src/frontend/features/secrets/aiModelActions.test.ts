// ADR-0034 §1: choosing the AI model in the store of the secrets screen: kept, refused by the trial with the key in use, or
// not sent.
import { afterEach, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { loaded } from "./secretsTestStore";

vi.mock("./mocks/api", { spy: true });

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

const chosen = { model: "gemini-3.5-flash-lite", plan: "free" } as const;

const asking = async (): Promise<ReturnType<typeof loaded>> => {
  const store = loaded("default");
  await store.ask({ kind: "model", id: "geminiKey" });
  return store;
};

it("ADR-0034 §1: kept, the window closes, the row shows it and it says «Modelo guardado.»", async () => {
  const store = await asking();
  await store.saveModel(chosen);
  expect(api.saveAiModel).toHaveBeenCalledWith(chosen, expect.any(String));
  expect([store.data.value.ai, store.asking.value]).toEqual([{ ...chosen, figures: null }, null]);
  expect(lastToast()).toMatchObject({ text: "Modelo guardado." });
});

it("ADR-0034 §1: refused, the window stays and says why", async () => {
  vi.mocked(api.saveAiModel).mockResolvedValueOnce({ isSaved: false, refusal: "noModel" });
  const store = await asking();
  await store.saveModel(chosen);
  expect([store.refusal.value, store.asking.value?.kind, store.data.value.ai]).toEqual([
    "noModel",
    "model",
    null,
  ]);
});

it("RF-GE-02: a save that fails says so with «Reintentar»", async () => {
  vi.mocked(api.saveAiModel).mockRejectedValueOnce(httpFailure("offline"));
  const store = await asking();
  await store.saveModel(chosen);
  expect(lastToast()).toMatchObject({ text: "No se pudo guardar el modelo" });
});
