// Opening a report from the header (RF-EM-01, RF-EM-02, ADR-0038): busy while the screen is drawn, one capture
// however many taps, then the dialog with it, or without it if the screen could not be drawn.
import { describe, expect, it, vi } from "vitest";
import { createReportOpening } from "./createReportOpening";

const later = (): {
  promise: Promise<Blob>;
  resolve: (shot: Blob) => void;
  reject: (error: Error) => void;
} => {
  let resolve: (shot: Blob) => void = () => undefined;
  let reject: (error: Error) => void = () => undefined;
  const promise = new Promise<Blob>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
};

const elsewhere = (): boolean => false;

describe("createReportOpening", () => {
  it("RF-EM-01: «Preparando…» while the screen is drawn, then the dialog with its capture", async () => {
    const drawn = later();
    const opening = createReportOpening(() => drawn.promise, elsewhere);
    const opened = opening.open();
    expect(opening.isPreparing.value).toBe(true);
    expect(opening.reporting.value).toBeNull();
    const shot = new Blob(["screen"]);
    drawn.resolve(shot);
    await opened;
    expect(opening.isPreparing.value).toBe(false);
    expect(opening.reporting.value).toEqual({ shot, hasSalaries: false });
  });

  it("RF-EM-01: taps while it prepares or while the dialog is open draw nothing more", async () => {
    const drawn = later();
    const capture = vi.fn(() => drawn.promise);
    const opening = createReportOpening(capture, elsewhere);
    const opened = opening.open();
    await opening.open();
    drawn.resolve(new Blob(["screen"]));
    await opened;
    await opening.open();
    expect(capture).toHaveBeenCalledOnce();
  });

  it("RF-EM-02: a screen that could not be drawn opens the dialog without a capture; closing it allows another", async () => {
    const drawn = later();
    const opening = createReportOpening(() => drawn.promise, elsewhere);
    const opened = opening.open();
    drawn.reject(new Error("could not draw"));
    await opened;
    expect(opening.isPreparing.value).toBe(false);
    expect(opening.reporting.value).toEqual({ shot: null, hasSalaries: false });
    opening.close();
    expect(opening.reporting.value).toBeNull();
  });

  it("S14 SRV-1 RF-RS-45: a screen with salaries is never drawn: the dialog opens without it, and knows why", async () => {
    const capture = vi.fn(async () => new Blob(["a salary"]));
    const opening = createReportOpening(capture, () => true);
    await opening.open();
    expect(capture).not.toHaveBeenCalled();
    expect(opening.isPreparing.value).toBe(false);
    expect(opening.reporting.value).toEqual({ shot: null, hasSalaries: true });
  });

  it("S14 UI-2 RF-RS-45: a screen with salaries that opens while it is drawn drops the picture, and it says why", async () => {
    const drawn = later();
    let isSalary = false;
    const opening = createReportOpening(
      () => drawn.promise,
      () => isSalary,
    );
    const opened = opening.open();
    isSalary = true;
    drawn.resolve(new Blob(["a salary"]));
    await opened;
    expect(opening.reporting.value).toEqual({ shot: null, hasSalaries: true });
  });

  it("S14 UI-2 RF-RS-45: also if they have already left it when the picture is ready; the next report starts afresh", async () => {
    const drawn = [later(), later()];
    let isSalary = false;
    let taps = 0;
    const opening = createReportOpening(
      () => (drawn[taps++] as ReturnType<typeof later>).promise,
      () => isSalary,
    );
    const opened = opening.open();
    isSalary = true;
    opening.onScreen();
    isSalary = false;
    opening.onScreen();
    drawn[0]?.resolve(new Blob(["a salary"]));
    await opened;
    expect(opening.reporting.value).toEqual({ shot: null, hasSalaries: true });
    opening.close();
    const again = opening.open();
    const shot = new Blob(["screen"]);
    drawn[1]?.resolve(shot);
    await again;
    expect(opening.reporting.value).toEqual({ shot, hasSalaries: false });
  });

  it("RF-EM-02, RNF-29: closed while it is prepared (they left the screens), that picture never opens", async () => {
    const drawn = [later(), later()];
    let taps = 0;
    const opening = createReportOpening(() => (drawn[taps++] as ReturnType<typeof later>).promise, elsewhere);
    const left = opening.open();
    opening.close();
    expect(opening.isPreparing.value).toBe(false);
    const next = opening.open();
    drawn[0]?.resolve(new Blob(["of before"]));
    await left;
    expect([opening.isPreparing.value, opening.reporting.value]).toEqual([true, null]);
    const shot = new Blob(["screen"]);
    drawn[1]?.resolve(shot);
    await next;
    expect(opening.reporting.value).toEqual({ shot, hasSalaries: false });
  });
});
