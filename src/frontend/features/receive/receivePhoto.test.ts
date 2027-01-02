// The photo of the delivery note (CU-13 step 1, RF-GE-07, RF-GE-19): the phone's own camera; what is not confirmed is discarded.
import { describe, expect, it, vi } from "vitest";
import * as api from "./api";
import { loaded, photo, read, resetEachTest } from "./receiveTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

describe("taking the photo", () => {
  it("CU-13: the phone's own camera takes its frame and reads it", async () => {
    const store = await loaded();
    store.grab.value = async () => photo;
    store.shoot();
    await vi.waitFor(() => expect(store.step.value).toBe("reading"));
    expect(api.readDeliveryNote).toHaveBeenCalledWith(photo, expect.any(Function));
  });

  it("CU-13: before the camera is on, nothing happens", async () => {
    const store = await loaded();
    store.shoot();
    expect(store.step.value).toBe("photo");
  });

  it("CU-13: a camera that shows nothing yet reads nothing", async () => {
    const store = await loaded();
    store.grab.value = async () => null;
    store.shoot();
    await vi.advanceTimersByTimeAsync(0);
    expect(store.step.value).toBe("photo");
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

  it("RF-GE-07: leaving discards it, and nothing when nothing was read", async () => {
    const store = await loaded();
    store.leave();
    expect(api.discardReading).not.toHaveBeenCalled();
    await read(store);
    store.leave();
    expect(api.discardReading).toHaveBeenCalledExactlyOnceWith("r1");
  });
});
