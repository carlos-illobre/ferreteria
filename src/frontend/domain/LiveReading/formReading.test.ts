// A photo that fills a form, seen while it is read (CU-15, RF-CO-04, RF-RE-03, RF-GE-07, RF-GE-09; ADR-0034 §9).
import { describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import type { ReadingStage } from "@shared/reading/types";
import { formReading } from "./formReading";

interface Doc {
  readingId: string | null;
}
interface Asked {
  tell: (stage: ReadingStage<never>) => void;
  ends: (readingId: string | null) => void;
  fails: (code?: string) => void;
}

const photo = new Blob(["factura"]);
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

const form = () => {
  const asked: Asked[] = [];
  const read = vi.fn(
    (_: Blob, tell: Asked["tell"]) =>
      new Promise<Doc>((resolve, reject) => {
        const failure = (code: string) =>
          new HttpError({ kind: "saveFailed", status: 502, code, message: "" });
        asked.push({
          tell,
          ends: (readingId) => resolve({ readingId }),
          fails: (code) => reject(code ? failure(code) : new Error("no answer")),
        });
      }),
  );
  const discard = vi.fn<(id: string) => Promise<void>>(async () => undefined);
  const onRead = vi.fn<(document: Doc) => void>();
  return { reading: formReading({ read, discard, onRead }), asked, read, discard, onRead };
};
const last = ({ asked }: { asked: Asked[] }): Asked => asked.at(-1) as Asked;

describe("a photo that fills a form", () => {
  it("RF-CO-04: its stages, and what it says fills the form; saved, its reading goes with it", async () => {
    const { reading, discard, onRead, ...one } = form();
    void reading.read(photo);
    last(one).tell({ stage: "looking" });
    expect([reading.step.value, reading.stage.value]).toEqual(["reading", { kind: "looking" }]);
    last(one).tell({ stage: "writing" });
    expect(reading.stage.value).toEqual({ kind: "writing" });
    last(one).ends("r1");
    await settled();
    expect([reading.step.value, reading.document.value]).toEqual(["read", { readingId: "r1" }]);
    expect(onRead).toHaveBeenCalledExactlyOnceWith({ readingId: "r1" });
    reading.leave(true);
    expect([discard.mock.calls, reading.step.value, reading.photo.value]).toEqual([[], "none", null]);
  });

  it("RF-GE-07: left without saving, it is discarded; that one that fails is left alone", async () => {
    const { reading, discard, ...one } = form();
    void reading.read(photo);
    last(one).ends("r1");
    await settled();
    discard.mockRejectedValueOnce(new Error("offline"));
    reading.leave();
    await settled();
    expect(discard.mock.calls).toEqual([["r1"]]);
  });

  it.each([
    ["cut once it had begun", "reading_incomplete", "cut"],
    ["not read", "reading_failed", "failed"],
    ["not answered", undefined, "failed"],
  ])("RF-GE-09: %s: it says so, and «Reintentar» reads the same photo", async (_, code, step) => {
    const { reading, read, ...one } = form();
    void reading.read(photo);
    last(one).fails(code);
    await settled();
    expect(reading.step.value).toBe(step);
    void reading.read();
    last(one).ends(null);
    await settled();
    expect([reading.step.value, read.mock.calls.map(([file]) => file)]).toEqual(["read", [photo, photo]]);
  });

  it("RF-GE-09: without a photo there is nothing to read", async () => {
    const { reading, read } = form();
    reading.stop();
    await reading.read();
    expect([reading.step.value, read.mock.calls]).toEqual(["none", []]);
  });
});

describe("«Dejar de leer»", () => {
  it("RF-GE-09: nothing fills the form by surprise; «Reintentar» joins the same reading", async () => {
    const { reading, read, onRead, ...one } = form();
    void reading.read(photo);
    reading.stop();
    expect(reading.step.value).toBe("stopped");
    void reading.read();
    last(one).ends("r1");
    await settled();
    expect([reading.step.value, read.mock.calls.length, onRead.mock.calls.length]).toEqual(["read", 1, 1]);
  });

  it("RF-GE-07: read late, it waits for «Reintentar» and is discarded when the form is saved by hand", async () => {
    const { reading, discard, onRead, ...one } = form();
    void reading.read(photo);
    reading.stop();
    last(one).ends("r1");
    await settled();
    expect([reading.step.value, onRead.mock.calls, discard.mock.calls]).toEqual(["stopped", [], []]);
    reading.leave(true);
    expect(discard.mock.calls).toEqual([["r1"]]);
  });

  it("RF-GE-07: with another photo, or the form closed, it is discarded as it comes", async () => {
    const { reading, discard, asked } = form();
    void reading.read(photo);
    void reading.read(new Blob(["otra"]));
    asked[1]?.ends("r2");
    await settled();
    asked[0]?.ends("r1");
    await settled();
    expect([reading.document.value, discard.mock.calls]).toEqual([{ readingId: "r2" }, [["r1"]]]);
    void reading.read(new Blob(["tercera"]));
    reading.leave();
    asked[2]?.ends(null);
    await settled();
    expect(discard.mock.calls).toEqual([["r1"], ["r2"]]);
  });
});
