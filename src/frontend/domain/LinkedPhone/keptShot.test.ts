// The phone's photo for an ask of the computer (RF-IN-11, ADR-0030 §2, ADR-0028 §6): sent again if the computer asks again,
// and uploaded once however many times it is tried.
import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import * as api from "./mocks/linkedPhoneApi";
import { createKeptShot } from "./createKeptShot";
import { productPhotoWay } from "./productPhotoWay";

vi.mock("./mocks/linkedPhoneApi", { spy: true });

afterEach(() => void vi.clearAllMocks());

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe("the photo kept while its ask is open", () => {
  it("RF-IN-11: asked again while it is on its way, it goes once more after it; ended, no more", async () => {
    const arrived: (() => void)[] = [];
    const send = vi.fn(() => new Promise<void>((resolve) => void arrived.push(resolve)));
    const shot = createKeptShot(send);
    shot.sendAgain();
    shot.sendAgain();
    await settle();
    expect(send).toHaveBeenCalledTimes(1);
    arrived[0]?.();
    await settle();
    expect(send).toHaveBeenCalledTimes(2);
    shot.sendAgain();
    shot.end();
    arrived[1]?.();
    await settle();
    expect(send).toHaveBeenCalledTimes(2);
  });
});

describe("how the photo goes", () => {
  const failed = (status: number): HttpError =>
    new HttpError({ kind: "saveFailed", status, code: null, message: "" });
  const photo = new Blob(["photo"]);

  it("ADR-0028 §6: tried again, it is not uploaded again", async () => {
    const way = productPhotoWay("ask");
    vi.mocked(api.sendProductPhoto).mockRejectedValueOnce(failed(0));
    await expect(way.send(photo, "key")).rejects.toThrow();
    await way.send(photo, "key");
    expect(api.uploadProductPhoto).toHaveBeenCalledOnce();
    expect(api.sendProductPhoto).toHaveBeenLastCalledWith("ask", "photo.webp", "key");
  });

  it("ADR-0026 §7: a server that no longer has it gets it again", async () => {
    const way = productPhotoWay("ask");
    vi.mocked(api.sendProductPhoto).mockRejectedValueOnce(failed(400));
    await expect(way.send(photo, "key")).rejects.toThrow();
    await way.send(photo, "another");
    expect(api.uploadProductPhoto).toHaveBeenCalledTimes(2);
  });
});
