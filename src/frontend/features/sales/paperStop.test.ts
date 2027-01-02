// «Dejar de leer» (CU-10, RF-VE-05, RF-GE-07, RF-GE-09): what was typed and what was read stay, as a cut; «Reintentar» goes on with the
// same reading, asked once; and the page that comes when nobody waits for it.
import { expect, it, vi } from "vitest";
import * as api from "./api";
import type { Paper } from "./createPaper";
import { createPaper } from "./createPaper";
import { customers } from "@domain/mocks/customers";
import { discardPaperReading, leavePaper, readPhoto } from "./paperReading";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { waitForPage } from "./paperStage";
import { brush, cable, names, products, reads, withTyped } from "./paperTestReading";
import { resetEachTest } from "./salesTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

const discarded = (): unknown[] => vi.mocked(api.discardReading).mock.calls.flat();
const stop = (paper: Paper): void => paper.stopReading.value?.();

it("RF-GE-09: what was typed and what was read stay, and it can be saved; what comes after changes nothing", async () => {
  const paper = withTyped();
  const reading = reads(paper);
  reading.see(brush);
  stop(paper);
  expect([paper.photo.value, products(paper)]).toEqual(["cut", ["Llave", names[0]]]);
  reading.see(cable);
  await reading.ends();
  expect([paper.photo.value, products(paper)]).toEqual(["cut", ["Llave", names[0]]]);
  // It was of this sheet: it goes with it.
  expect([paper.reading.value?.readingId, discarded()]).toEqual(["r1", []]);
  discardPaperReading(paper);
  expect(discarded()).toEqual(["r1"]);
});

it("RF-GE-09: stopped before anything was read, one sale stays to fill in", () => {
  const paper = createPaper("2026-12-09");
  reads(paper);
  stop(paper);
  expect([paper.photo.value, products(paper)]).toEqual(["cut", [""]]);
});

it("RF-GE-09: «Reintentar» while it is still read goes on with it, with what it told meanwhile, and asks nothing", async () => {
  const paper = createPaper("2026-12-09");
  const reading = reads(paper);
  reading.see(brush);
  stop(paper);
  reading.see(cable);
  const again = readPhoto(paper, customers);
  expect([paper.photo.value, products(paper)]).toEqual(["reading", names.slice(0, 2)]);
  await reading.ends();
  await again;
  expect([paper.photo.value, products(paper), paper.reading.value?.readingId]).toEqual(["read", names, "r1"]);
  expect([vi.mocked(api.readNotebookPage).mock.calls.length, discarded()]).toEqual([1, []]);
});

it("RF-GE-09: come whole once it was stopped, «Reintentar» gets the same one, which is not discarded", async () => {
  const paper = createPaper("2026-12-09");
  const reading = reads(paper);
  stop(paper);
  await reading.ends();
  await reads(paper, null).ends();
  expect([products(paper), paper.reading.value?.readingId, discarded()]).toEqual([names, "r1", []]);
});

it("RF-GE-07: stopped, and another photo taken or the sheet closed: the late one is discarded", async () => {
  const paper = createPaper("2026-12-09");
  const first = reads(paper);
  first.see(brush);
  stop(paper);
  const second = reads(paper, new Blob(["the page again"]));
  await first.ends();
  expect(discarded()).toEqual(["r1"]);
  await second.ends({ readingId: "r2" });
  expect([products(paper), paper.reading.value?.readingId]).toEqual([names, "r2"]);
  const third = reads(paper, new Blob(["another page"]));
  stop(paper);
  leavePaper(paper);
  await third.ends({ readingId: "r3" });
  expect(discarded()).toEqual(["r1", "r3"]);
});

it("RF-GE-10: what waits says what for: with no AI chosen nothing is read", () => {
  expect(waitForPage()).toBe("Esperá a que se termine de leer la hoja o tocá «Dejar de leer».");
  aiSpend.value = "notChosen";
  expect(waitForPage()).toBe("Esperá a que se guarde la foto.");
  aiSpend.value = "ok";
});

it("RF-GE-10: a late one that kept no reading leaves nothing to discard", async () => {
  const paper = createPaper("2026-12-09");
  const reading = reads(paper);
  stop(paper);
  await reading.ends({ readingId: null });
  expect([paper.reading.value, discarded()]).toEqual([null, []]);
});
