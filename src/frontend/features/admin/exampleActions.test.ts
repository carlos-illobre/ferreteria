// RF-GE-10 ADR-0034 §1: deleting the photos for the AI test, from the store of Administración.
import { signal } from "@preact/signals";
import { afterEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { ExampleGroup } from "@shared/reading/types";
import * as api from "./api";
import { exampleActions } from "./exampleActions";

vi.mock("./mocks/api", { spy: true });

const groups: ExampleGroup[] = [
  { name: "Remitos", examples: [{ id: "1", photo: "/foto", title: "Remito 1", facts: [] }] },
];

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("exampleActions", () => {
  it("RF-GE-10: deleted, they leave the screen, and it says so", async () => {
    const aiExamples = signal(groups);
    await exampleActions({ aiExamples }).deleteExamples();
    expect(api.deleteAiExamples).toHaveBeenCalledOnce();
    expect(aiExamples.value).toEqual([]);
    expect(lastToast()?.text).toBe("Se borraron las fotos de ejemplo");
  });

  it("RF-GE-10 RF-GE-02: not deleted, they stay on the screen, with «Reintentar»", async () => {
    vi.mocked(api.deleteAiExamples).mockRejectedValueOnce(httpFailure("saveFailed"));
    const aiExamples = signal(groups);
    await exampleActions({ aiExamples }).deleteExamples();
    expect(aiExamples.value).toEqual(groups);
    expect(lastToast()?.text).toContain("No se pudieron borrar las fotos de ejemplo");
  });
});
