// Body size (ADR-0043 §5, ADR-0054 §2): the standard cap for everything, and a larger body only for a file that
// mayUpload lets through, up to what the route that saves it raises.
import { describe, expect, it } from "vitest";
import { createBodyLimit, raiseBodyLimit } from "./bodyLimit";
import { testHost, userHeader } from "./guardFixtures";

const kb = 1024;
const photoBytes = 300 * kb;

const app = testHost()
  .use(
    createBodyLimit({
      standardBytes: 100 * kb,
      fileTypes: ["image/webp"],
      mayUpload: async (c) => c.req.header(userHeader) !== undefined,
    }),
  )
  .post("/photo", async (c) => {
    raiseBodyLimit(c, photoBytes);
    return c.json({ size: (await c.req.arrayBuffer()).byteLength });
  })
  .post("/note", async (c) => c.json({ size: (await c.req.arrayBuffer()).byteLength }));

const send = async (path: string, size: number, headers: Record<string, string>): Promise<Response> =>
  app.request(path, { method: "POST", body: new Uint8Array(size), headers });
const photo = { "Content-Type": "image/webp", [userHeader]: "u1" };

describe("bodyLimit", () => {
  it("ADR-0043 §5: up to the standard cap any body passes", async () => {
    const response = await send("/note", 100 * kb, { [userHeader]: "u1" });
    expect(await response.json()).toEqual({ size: 100 * kb });
  });

  it("ADR-0043 §5: an action without a body passes", async () => {
    expect(await (await app.request("/note", { method: "POST" })).json()).toEqual({ size: 0 });
  });

  it.each([
    ["a file of someone mayUpload refuses", "/photo", { "Content-Type": "image/webp" }],
    ["a body that declares no type", "/photo", { [userHeader]: "u1" }],
    [
      "a body of a type that is no file",
      "/photo",
      { "Content-Type": "application/json", [userHeader]: "u1" },
    ],
    ["a file on a route that does not raise the cap", "/note", photo],
  ])("ADR-0043 §5: over the standard cap, %s answers 413", async (_, path, headers) => {
    const response = await send(path, 100 * kb + 1, headers);
    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ code: "body_too_large" });
  });

  it("ADR-0043 §5: with raiseBodyLimit a file passes up to the new cap and not over it", async () => {
    const atCap = await send("/photo", photoBytes, { ...photo, "Content-Type": "image/webp; q=1" });
    expect(await atCap.json()).toEqual({ size: photoBytes });
    const over = await send("/photo", photoBytes + 1, photo);
    expect(over.status).toBe(413);
    expect(await over.json()).toMatchObject({ code: "body_too_large" });
  });
});
