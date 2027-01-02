// ADR-0034 §1: choosing the AI model in the store of the secrets screen: kept, refused by the trial with the key in use, or
// not sent.
import { afterEach, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { SecretsData } from "@shared/secrets/types";
import * as api from "./api";
import { secretsMockData } from "./mocks/secretsMockData";
import { loaded } from "./secretsTestStore";

vi.mock("./mocks/api", { spy: true });

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

const chosen = { model: "gemini-3.5-flash-lite" } as const;

const asking = async (): Promise<ReturnType<typeof loaded>> => {
  const store = loaded("default");
  await store.ask({ kind: "model" });
  return store;
};

it("ADR-0034 §1: kept, the window closes, the row shows it and it says «Modelo guardado.»", async () => {
  const store = await asking();
  await store.saveModel(chosen);
  expect(api.saveAiModel).toHaveBeenCalledWith(chosen, expect.any(String));
  expect([store.data.value.ai, store.asking.value]).toEqual([{ ...chosen, figures: null }, null]);
  expect(lastToast()).toMatchObject({ text: "Modelo guardado." });
});

it("ADR-0067 §8: the one of the suppliers' lists is kept apart, and says the same", async () => {
  const store = await asking();
  await store.saveRecipeModel({ model: "claude-opus-5-6" });
  expect(api.saveAiModel).not.toHaveBeenCalled();
  expect(store.data.value.recipeModel).toBe("claude-opus-5-6");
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

// ADR-0049 §3.1: an action's answer never has it.
const withEnding = (ending: string): SecretsData => ({
  ...secretsMockData.aiClaude(),
  issuesRepo: ending,
});

it("RF-CF-29: after a change the screen is read again, for the endings of the keys", async () => {
  const store = await asking();
  vi.mocked(api.getSecrets).mockResolvedValueOnce(withEnding("leido/otra-vez"));
  await store.saveModel(chosen);
  await vi.waitFor(() => expect(store.data.value.issuesRepo).toBe("leido/otra-vez"));
});

it("RF-CF-29: not answered, or late, after another change, what is on screen stays", async () => {
  const store = await asking();
  vi.mocked(api.getSecrets).mockRejectedValueOnce(httpFailure("offline"));
  await store.saveModel(chosen);
  expect(store.data.value.ai?.model).toBe(chosen.model);
  let answer: (data: SecretsData) => void = () => undefined;
  vi.mocked(api.getSecrets).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  const late = store.refresh();
  const newer = secretsMockData.aiGoogle();
  store.data.value = newer;
  answer(withEnding("tarde/ya"));
  await late;
  expect(store.data.value).toBe(newer);
});
