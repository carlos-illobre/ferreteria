// The photo any screen of the computer asks the user's phone for (RF-GE-19, RF-US-04, ADR-0030 §2): the ask reaches the
// phone and the photo the computer, each with the ask's id and what it is of; nothing is stored nor audited.
import { describe, expect, it } from "vitest";
import { addSession, eventText as event, openChannel, type Channel } from "@backend/app/eventsFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { purposePermissions } from "@backend/app/photoPermissions";
import { postJson } from "@backend/app/postJson";
import { shownEntries } from "@backend/app/shownEntryFixtures";
import { commonIds } from "@backend/db/seed/commonIds";
import { webpPhoto } from "@backend/reading/testReading";
import type { PermissionId } from "@modules/access/shared/types";
import type { PhotoPurpose } from "@shared/phonePhoto/types";
import { securityLimits } from "@shared/security/securityLimits";
import { receiveApp, type ReceiveApp } from "./receiveFixtures";

const note = { id: "ask-1", purpose: "deliveryNote" } as const;

const statusOf = async (sent: Response | Promise<Response>): Promise<number> => (await sent).status;
const ask = (app: ReceiveApp, body: object): Promise<Response> =>
  Promise.resolve(
    app.request("/api/receive/askPhoto", postJson({ ...note, isOpen: true, productId: null, ...body })),
  );
const closed = (app: ReceiveApp, body: object): Promise<Response> =>
  Promise.resolve(app.request("/api/receive/photoClosed", postJson(body)));
const send = (app: ReceiveApp, query: string, body: Uint8Array = webpPhoto(5)): Promise<Response> =>
  Promise.resolve(
    app.request(`/api/receive/phonePhoto${query}`, {
      method: "POST",
      body,
      headers: { "Content-Type": "image/webp" },
    }),
  );

// A device's channel, past its presence.
const listening = async (app: ReceiveApp, headers?: Record<string, string>): Promise<Channel> => {
  const channel = await openChannel(app, headers);
  await channel.next();
  return channel;
};

describe("the phone's photo for the computer", () => {
  it("RF-GE-19: the computer's ask opens and closes the phone's camera", async () => {
    const app = await receiveApp();
    const phone = await listening(app, await addSession(app, "phone"));
    expect(await (await ask(app, {})).json()).toEqual(note);
    expect(await phone.next()).toBe(event("photoAsk", { ...note, isOpen: true, productName: null }));
    await ask(app, { isOpen: false });
    expect(await phone.next()).toBe(event("photoAsk", { ...note, isOpen: false, productName: null }));
    await phone.close();
  });

  it("RF-IN-11: the ask for a product's photo names it; one that does not exist answers 404", async () => {
    const app = await receiveApp();
    const productId = commonIds.products.tape;
    const phone = await listening(app, await addSession(app, "phone"));
    const { name } = await app.db
      .selectFrom("product")
      .select("name")
      .where("id", "=", productId)
      .executeTakeFirstOrThrow();
    await ask(app, { purpose: "product", productId });
    const heard = { id: "ask-1", purpose: "product", isOpen: true, productName: name };
    expect(await phone.next()).toBe(event("photoAsk", heard));
    expect(await statusOf(ask(app, { purpose: "product", productId: "nothing" }))).toBe(404);
    expect(await statusOf(ask(app, { purpose: "product" }))).toBe(404);
    await phone.close();
  });

  it("RF-GE-19 ADR-0026 §1 RNF-01: the photo reaches the computer as it was taken; nothing is stored nor audited", async () => {
    const app = await receiveApp();
    const computer = await listening(app);
    const photo = webpPhoto(5);
    expect(await (await send(app, "?id=ask-1&purpose=notebook", photo)).json()).toEqual({ bytes: 64 });
    const text = Buffer.from(photo).toString("base64");
    expect(await computer.next()).toBe(
      event("phonePhoto", { id: "ask-1", purpose: "notebook", photo: text }),
    );
    expect(app.files()).toEqual([]);
    expect(await shownEntries(app.db)).toEqual([]);
    await computer.close();
  });

  it("RF-GE-19: the phone's camera closed without a photo is told to the computer", async () => {
    const app = await receiveApp();
    const computer = await listening(app);
    await closed(app, note);
    expect(await computer.next()).toBe(event("phonePhoto", { ...note, photo: null }));
    await computer.close();
  });

  it("RF-GE-19: an ask or a photo that does not say what it is of answers 400", async () => {
    const app = await receiveApp();
    expect(await statusOf(ask(app, { isOpen: "yes" }))).toBe(400);
    expect(await statusOf(ask(app, { purpose: "selfie" }))).toBe(400);
    expect(await statusOf(send(app, ""))).toBe(400);
    expect(await statusOf(send(app, "?id=ask-1&purpose=selfie"))).toBe(400);
  });

  it("ADR-0043 §5: what is not a WebP photo answers 415", async () => {
    const app = await receiveApp();
    expect(await statusOf(send(app, "?id=ask-1&purpose=invoice", new Uint8Array(64)))).toBe(415);
  });
});

describe("how many photos", () => {
  it("RF-GE-19 RNF-30: past the hour's cap of the account it answers 429 and nothing goes; the next hour again", async () => {
    const app = await receiveApp();
    app.setNow("2026-12-16T18:00:00.000Z");
    const one = (): Promise<number> => statusOf(send(app, "?id=ask-1&purpose=deliveryNote"));
    const cap = securityLimits.phonePhotosPerAccountHour;
    const statuses = new Set<number>();
    for (let n = 0; n < cap; n += 1) statuses.add(await one());
    expect([...statuses, await one()]).toEqual([200, 429]);
    app.setNow("2026-12-16T19:00:00.000Z");
    expect(await one()).toBe(200);
  }, 30_000);
});

describe("the permission of each photo", () => {
  const purposes = Object.entries(purposePermissions) as [PhotoPurpose, PermissionId][];

  it.each(purposes)("RF-GE-19 RF-US-22: %s asks for %s, and no other one is enough", async (purpose, own) => {
    const app = await receiveApp();
    const productId = commonIds.products.tape;
    const statuses = async (): Promise<number[]> => [
      await statusOf(ask(app, { purpose, productId })),
      await statusOf(send(app, `?id=ask-1&purpose=${purpose}`)),
      await statusOf(closed(app, { id: "ask-1", purpose })),
    ];
    await holdOnly(app, [own]);
    expect(await statuses()).toEqual([200, 200, 200]);
    const others = purposes.map(([, permission]) => permission).filter((permission) => permission !== own);
    await holdOnly(app, others);
    expect(await statuses()).toEqual([403, 403, 403]);
    await holdOnly(app, ["sell.charge"]);
    expect(await statuses()).toEqual([403, 403, 403]);
  });
});
