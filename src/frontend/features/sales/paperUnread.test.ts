// The paper sales with no AI chosen (RF-GE-10, ADR-0034 §1): the photo of the page is not read; the sheet stays to
// be typed with the photo in sight, and its reading is kept so that saving makes it an example.
import { afterEach, describe, expect, it, vi } from "vitest";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { customers } from "@domain/mocks/customers";
import * as api from "./api";
import { createPaper } from "./createPaper";
import { readPhoto } from "./paperReading";
import { paperToSave } from "./paperToSave";
import { stageText } from "./paperStage";
import { resetEachTest } from "./salesTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

afterEach(() => {
  aiSpend.value = "ok";
});

const unreadPage = (readingId: string | null) => async () => {
  aiSpend.value = "notChosen";
  return { head: "", day: null, lines: [], readingId };
};

describe("with no AI chosen", () => {
  it("RF-GE-10: the photo stays in sight, the sheet as it was, and saving names its reading", async () => {
    const paper = createPaper("2026-12-09");
    const photo = new Blob(["page"], { type: "image/webp" });
    vi.mocked(api.readNotebookPage).mockImplementationOnce(unreadPage("e1"));
    await readPhoto(paper, customers, photo);
    expect([paper.photo.value, paper.file.value, paper.sales.value.length]).toEqual(["unread", photo, 1]);
    expect(paperToSave(paper).reading).toEqual({ readingId: "e1", isCorrected: false });
  });

  it("RF-GE-10: while it goes up, nothing promises that it is read", () => {
    aiSpend.value = "notChosen";
    expect(stageText({ kind: "sending", percent: 0 })).toBe("Guardando la foto…");
  });

  it("RF-GE-10: without a reading (mocks mode), nothing to name", async () => {
    const paper = createPaper("2026-12-09");
    vi.mocked(api.readNotebookPage).mockImplementationOnce(unreadPage(null));
    await readPhoto(paper, customers, new Blob(["page"]));
    expect([paper.photo.value, paper.reading.value]).toEqual(["unread", null]);
  });
});
