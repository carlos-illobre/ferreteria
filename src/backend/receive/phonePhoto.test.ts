// The photo the computer asks the user's phone for (CU-13 step 1, ADR-0030 §2): the ask reaches the phone and the
// photo the computer.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { webpPhoto } from "@backend/reading/testReading";
import { addSession, eventText as event, openChannel } from "@backend/app/eventsFixtures";
import { receiveApp } from "./receiveFixtures";

describe("the phone's photo for the computer", () => {
  it("ADR-0030 §2: the computer's ask opens and closes the phone's camera", async () => {
    const app = await receiveApp();
    const phone = await openChannel(app, await addSession(app, "phone"));
    await phone.next();
    expect(await (await app.request("/api/receive/askPhoto", postJson({ isOpen: true }))).json()).toEqual({
      isOpen: true,
    });
    expect(await phone.next()).toBe(event("askPhoto", { isOpen: true }));
    await app.request("/api/receive/askPhoto", postJson({ isOpen: false }));
    expect(await phone.next()).toBe(event("askPhoto", { isOpen: false }));
    await phone.close();
  });

  it("ADR-0030 §2: an ask without whether the camera opens answers 400", async () => {
    const app = await receiveApp();
    expect((await app.request("/api/receive/askPhoto", postJson({ isOpen: "yes" }))).status).toBe(400);
  });

  it("ADR-0030 §2 ADR-0026 §1: the photo reaches the computer as it was taken, and nothing is stored", async () => {
    const app = await receiveApp();
    const computer = await openChannel(app);
    await computer.next();
    const photo = webpPhoto(5);
    const sent = await app.request("/api/receive/phonePhoto", {
      method: "POST",
      body: photo,
      headers: { "Content-Type": "image/webp" },
    });
    expect(await sent.json()).toEqual({ bytes: 64 });
    expect(await computer.next()).toBe(
      event("deliveryPhoto", { photo: Buffer.from(photo).toString("base64") }),
    );
    expect(app.files()).toEqual([]);
    await computer.close();
  });

  it("ADR-0043 §5: what is not a WebP photo answers 415", async () => {
    const app = await receiveApp();
    const sent = await app.request("/api/receive/phonePhoto", {
      method: "POST",
      body: new Uint8Array(64),
      headers: { "Content-Type": "image/webp" },
    });
    expect(sent.status).toBe(415);
  });
});
