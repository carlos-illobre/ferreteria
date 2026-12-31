// The photo of a product the computer asks the user's phone for (RF-IN-11, RF-US-04, ADR-0030 §2): the ask reaches the
// phone with the product's name, and the photo the computer with the ask's id; nothing is kept nor audited.
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { addSession, eventText as event, openChannel, type Channel } from "@backend/app/eventsFixtures";
import { nameAsLogo, nameAsProductPhoto, storeFile } from "@backend/app/fileOwnerFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { shownEntries } from "@backend/app/shownEntryFixtures";
import type { TestApp } from "@backend/app/testApp";
import { webpPhoto } from "@backend/reading/testReading";
import { ids } from "./catalogFixtures";

const photo = webpPhoto(7);

const upload = async (app: TestApp): Promise<string> => {
  const sent = await app.request("/api/catalog/photo", {
    method: "POST",
    body: photo,
    headers: { "Content-Type": "image/webp" },
  });
  return ((await sent.json()) as { file: string }).file;
};

const send = (app: TestApp, body: unknown): Promise<Response> =>
  Promise.resolve(app.request("/api/catalog/productPhoto", postJson(body)));
const ask = (app: TestApp, body: unknown): Promise<Response> =>
  Promise.resolve(app.request("/api/catalog/askProductPhoto", postJson(body)));

// A device's channel, past its presence.
const listening = async (app: TestApp, headers?: Record<string, string>): Promise<Channel> => {
  const channel = await openChannel(app, headers);
  await channel.next();
  return channel;
};

describe("the phone's photo of a product for the computer", () => {
  it("RF-IN-11 RF-US-04: the ask opens the phone's camera with the product's name, and its end closes it", async () => {
    const app = await seededApp();
    const phone = await listening(app, await addSession(app, "phone"));
    const { name } = await app.db
      .selectFrom("product")
      .select("name")
      .where("id", "=", ids.wrench)
      .executeTakeFirstOrThrow();
    expect(await (await ask(app, { id: "ask-1", productId: ids.wrench })).json()).toEqual({ id: "ask-1" });
    expect(await phone.next()).toBe(event("askProductPhoto", { id: "ask-1", productName: name }));
    await ask(app, { id: "ask-1", productId: null });
    expect(await phone.next()).toBe(event("askProductPhoto", { id: "ask-1", productName: null }));
    await phone.close();
  });

  it("RF-IN-11: a product that does not exist answers 404", async () => {
    const app = await seededApp();
    expect((await ask(app, { id: "ask-1", productId: "nothing" })).status).toBe(404);
  });

  it("RF-IN-11 ADR-0026 §7: the photo reaches the computer with the ask's id; it is not kept and leaves no entry", async () => {
    const app = await seededApp();
    const computer = await listening(app);
    const file = await upload(app);
    expect(await (await send(app, { id: "ask-1", file })).json()).toEqual({ id: "ask-1" });
    const text = Buffer.from(photo).toString("base64");
    expect(await computer.next()).toBe(event("productPhoto", { id: "ask-1", photo: text }));
    expect(readdirSync(app.filesDir)).toEqual([]);
    expect(await shownEntries(app.db)).toEqual([]);
    await computer.close();
  });

  it("RF-IN-11: the phone's camera closed without a photo is told to the computer", async () => {
    const app = await seededApp();
    const computer = await listening(app);
    await send(app, { id: "ask-1", file: null });
    expect(await computer.next()).toBe(event("productPhoto", { id: "ask-1", photo: null }));
    await computer.close();
  });

  it("RF-IN-11 ADR-0047 §3: a file never uploaded, or one of a screen the person may not see, answers 400 and stays", async () => {
    const app = await seededApp();
    await holdOnly(app, ["products.view", "products.edit"]);
    expect((await send(app, { id: "ask-1", file: `${"0".repeat(64)}.webp` })).status).toBe(400);
    const logo = storeFile(app, "webp");
    await nameAsLogo(app, logo);
    expect((await send(app, { id: "ask-1", file: `${logo}.webp` })).status).toBe(400);
    expect(readdirSync(app.filesDir)).toEqual([`${logo}.webp`]);
  });

  it("RF-IN-11 ADR-0026 §6: the same photo a product already shows goes to the computer, and the product keeps it", async () => {
    const app = await seededApp();
    const shown = storeFile(app, "webp");
    await nameAsProductPhoto(app, shown);
    expect((await send(app, { id: "ask-1", file: `${shown}.webp` })).status).toBe(200);
    expect(readdirSync(app.filesDir)).toEqual([`${shown}.webp`]);
  });

  it("RF-US-22: without «Cambiar productos» the server refuses the ask and the photo", async () => {
    const app = await seededApp();
    await holdOnly(app, ["products.view"]);
    expect((await ask(app, { id: "ask-1", productId: ids.wrench })).status).toBe(403);
    expect((await send(app, { id: "ask-1", file: null })).status).toBe(403);
  });
});
