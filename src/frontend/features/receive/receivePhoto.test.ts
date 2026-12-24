// The photo of the delivery note (CU-13 step 1, RF-GE-07, ADR-0030 §2): the phone's own camera, or the linked
// phone's for the computer; what is not confirmed is discarded.
import { describe, expect, it, vi } from "vitest";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import * as api from "./api";
import { loaded, photo, read, resetEachTest } from "./receiveTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

describe("taking the photo", () => {
  it("CU-13: the phone's own camera takes its frame and reads it", async () => {
    const store = await loaded();
    store.grab.value = async () => photo;
    store.shoot(false);
    await vi.waitFor(() => expect(store.step.value).toBe("reading"));
    expect(api.readDeliveryNote).toHaveBeenCalledWith(photo);
  });

  it("CU-13: a camera that shows nothing yet reads nothing", async () => {
    const store = await loaded();
    store.grab.value = async () => null;
    store.shoot(true);
    await vi.advanceTimersByTimeAsync(0);
    expect([store.step.value, api.askPhonePhoto]).toEqual(["photo", api.askPhonePhoto]);
    expect(api.readDeliveryNote).not.toHaveBeenCalled();
  });

  it("ADR-0030 §2: the computer asks the linked phone, and the photo it takes is read", async () => {
    const store = await loaded();
    const stop = api.listenPhonePhoto(store.takePhoto);
    store.shoot(true);
    expect([store.isShooting.value, store.isPhoneAsked.value]).toEqual([true, true]);
    await vi.advanceTimersByTimeAsync(700);
    expect([store.isShooting.value, store.isPhoneAsked.value, store.step.value]).toEqual([
      false,
      false,
      "reading",
    ]);
    stop();
  });

  it("ADR-0030 §2: with no phone connected, or the phone not answering, it says so", async () => {
    const store = await loaded();
    store.shoot(false);
    expect(lastToast()?.text).toBe("No se pudo abrir la cámara del celular");
    vi.mocked(api.askPhonePhoto).mockRejectedValueOnce(new Error("offline"));
    store.shoot(true);
    await vi.advanceTimersByTimeAsync(0);
    expect([lastToast()?.text, store.isShooting.value]).toEqual([
      "No se pudo abrir la cámara del celular",
      false,
    ]);
    expect(api.askPhonePhoto).toHaveBeenCalledOnce();
  });

  it("ADR-0030 §2: a photo that arrives once past the photo step is not read", async () => {
    const store = await loaded();
    store.manual();
    store.takePhoto(photo);
    expect(api.readDeliveryNote).not.toHaveBeenCalled();
  });
});

describe("discarding the reading", () => {
  it("RF-GE-07: «Sacar otra» discards what was read and goes back to the photo", async () => {
    const store = await loaded();
    await read(store);
    store.retake();
    expect([store.step.value, store.readingId.value]).toEqual(["photo", null]);
    expect(api.discardReading).toHaveBeenCalledExactlyOnceWith("r1");
  });

  it("RF-GE-07: a discard that fails is left alone", async () => {
    const store = await loaded();
    await read(store);
    vi.mocked(api.discardReading).mockRejectedValueOnce(new Error("offline"));
    store.retake();
    await vi.advanceTimersByTimeAsync(0);
    expect(store.step.value).toBe("photo");
  });

  it("RF-GE-07 ADR-0030 §2: leaving discards it and closes the phone's camera if it was asked", async () => {
    const store = await loaded();
    await read(store);
    store.isPhoneAsked.value = true;
    vi.mocked(api.askPhonePhoto).mockRejectedValueOnce(new Error("offline"));
    store.leave();
    await vi.advanceTimersByTimeAsync(0);
    expect(api.discardReading).toHaveBeenCalledExactlyOnceWith("r1");
    expect(api.askPhonePhoto).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("RF-GE-07: leaving with nothing read discards nothing", async () => {
    const store = await loaded();
    store.leave();
    expect([api.discardReading, api.askPhonePhoto].map((spy) => vi.mocked(spy).mock.calls.length)).toEqual([
      0, 0,
    ]);
  });
});
