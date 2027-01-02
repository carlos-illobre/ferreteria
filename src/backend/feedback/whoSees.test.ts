// RF-EM-07, RF-US-19, RF-US-24: who sees what in Sugerencias, on every route: who reviews the reports, all of them; anybody
// else, only the ones they sent, with their captures, and never their state to change.
import { describe, expect, it } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { codeOf, twoPeople } from "./feedbackFixtures";

const shotOf = (file: string): object => ({ shots: [{ name: "Vender", file }] });

describe("whoever does not review the reports", () => {
  it("RF-EM-07: lists only the ones they sent; who reviews them, all", async () => {
    const { reviewer, bruno, carla } = await twoPeople();
    await reviewer.send({ message: "De Ana" });
    await bruno.send({ message: "De Bruno" });
    const said = async (who: typeof bruno) => (await who.list()).map(({ message }) => message).sort();
    expect(await said(reviewer)).toEqual(["De Ana", "De Bruno"]);
    expect(await said(bruno)).toEqual(["De Bruno"]);
    expect(await said(carla)).toEqual([]);
  });

  it("RF-EM-03, RF-EM-07: does not change a state, not even of their own", async () => {
    const { bruno } = await twoPeople();
    const { id } = await bruno.send();
    expect(await codeOf(await bruno.post("state", { reportId: id, state: "done" }))).toEqual([
      403,
      "no_permission",
    ]);
    expect(await bruno.list()).toMatchObject([{ state: "open" }]);
  });

  it.each([
    ["seen", {}],
    ["edit", { version: 0, kind: "idea", message: "Cambiado", shots: [] }],
    ["comment", { text: "Hola" }],
  ])("RF-EM-07: %s of somebody else's report is refused, and nothing changes", async (action, body) => {
    const { reviewer, bruno, carla } = await twoPeople();
    const { id } = await bruno.send();
    const refused = await carla.post(action, { reportId: id, ...body });
    expect(await codeOf(refused)).toEqual([403, "no_permission"]);
    expect(await reviewer.list()).toMatchObject([
      { message: "El total no cambió", version: 0, comments: [] },
    ]);
    expect((await bruno.post(action, { reportId: id, ...body })).status).toBe(200);
    expect((await reviewer.post(action, { reportId: id, ...body, version: 1 })).status).toBe(200);
  });

  it.each(["editComment", "deleteComment"])(
    "RF-EM-05, RF-EM-07: %s is only for who wrote it, and not even for them once they no longer see the report",
    async (action) => {
      const { app, reviewer, bruno, carla } = await twoPeople();
      const { id } = await bruno.send();
      await reviewer.post("comment", { reportId: id, text: "Lo miro" });
      const [comment] = (await bruno.list())[0]?.comments ?? [];
      const body = { commentId: comment?.id, text: "Otra cosa" };
      expect(await codeOf(await bruno.post(action, body))).toEqual([403, "comment_not_own"]);
      expect(await codeOf(await carla.post(action, body))).toEqual([403, "no_permission"]);
      await holdOnly(app, ["sell.charge"]);
      expect(await codeOf(await reviewer.post(action, body))).toEqual([403, "no_permission"]);
      expect((await bruno.list())[0]?.comments).toMatchObject([{ text: "Lo miro", isEdited: false }]);
    },
  );

  it("RF-EM-07, SRV-5: gets the captures of their own reports, without any permission, and nobody else's", async () => {
    const { app, reviewer, bruno, carla } = await twoPeople();
    const file = await bruno.upload();
    await bruno.send(shotOf(file));
    await holdOnly(app, [], "bruno");
    const statusFor = async (who: typeof bruno) => (await who.get(`/api/files/${file}`)).status;
    expect([await statusFor(bruno), await statusFor(reviewer), await statusFor(carla)]).toEqual([
      200, 200, 403,
    ]);
  });

  it("RF-EM-07: a capture the reviewer adds is seen by who sent the report; taken out, by nobody", async () => {
    const { reviewer, bruno } = await twoPeople();
    const { id } = await bruno.send();
    const file = await reviewer.upload();
    const edit = { reportId: id, kind: "error", message: "El total no cambió" };
    await reviewer.post("edit", { ...edit, version: 0, ...shotOf(file) });
    expect((await bruno.get(`/api/files/${file}`)).status).toBe(200);
    await bruno.post("edit", { ...edit, version: 1, shots: [] });
    expect([
      (await bruno.get(`/api/files/${file}`)).status,
      (await reviewer.get(`/api/files/${file}`)).status,
    ]).toEqual([404, 404]);
  });

  it("RF-EM-07, RF-US-19: naming a file somebody else uploaded opens it to nobody: it is refused, sending and editing", async () => {
    const { reviewer, bruno, carla } = await twoPeople();
    const file = await bruno.upload();
    await bruno.send(shotOf(file));
    const own = await carla.send();
    const sent = await carla.post("send", {
      ...{ kind: "error", message: "Mío", from: "Vender", fromPath: null },
      ...shotOf(file),
    });
    expect(await codeOf(sent)).toEqual([400, "capture_not_uploaded"]);
    const edited = await carla.post("edit", {
      ...{ reportId: own.id, version: 0, kind: "error", message: "Mío" },
      ...shotOf(file),
    });
    expect(await codeOf(edited)).toEqual([400, "capture_not_uploaded"]);
    expect((await carla.get(`/api/files/${file}`)).status).toBe(403);
    expect(await reviewer.list()).toHaveLength(2);
  });
});
