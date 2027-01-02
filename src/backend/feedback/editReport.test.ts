// RF-EM-06: a report already sent is edited by who sent it and by who reviews them; what it said at first is kept, and two
// people at once never lose anything in silence.
import { describe, expect, it } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import type { Report } from "@shared/feedback/types";
import { codeOf, twoPeople, type Asker } from "./feedbackFixtures";

const first = { kind: "error", message: "El total no cambió", shots: [] };

const edit = async (who: Asker, report: Report, said: object): Promise<Report> => {
  const body = { reportId: report.id, version: report.version, ...first, ...said };
  return (await (await who.post("edit", body)).json()) as Report;
};

describe("editing a report (RF-EM-06)", () => {
  it("RF-EM-06: says who edited it and when, and keeps what it said at first through every edit", async () => {
    const { app, reviewer, bruno } = await twoPeople();
    const sent = await bruno.send();
    expect([sent.version, sent.edit]).toEqual([0, null]);
    const once = await edit(bruno, sent, { message: "  El total no cambió con Mercado Pago  " });
    expect(once).toMatchObject({
      message: "El total no cambió con Mercado Pago",
      version: 1,
      edit: {
        who: "Bruno Inventado",
        when: "Hoy, 12:00",
        original: { kind: "error", message: first.message },
      },
    });
    app.setNow("2026-12-16T16:30:00.000Z");
    const twice = await edit(reviewer, once, { kind: "idea", message: "Que el total se vea cambiar" });
    expect(twice).toMatchObject({
      kind: "idea",
      version: 2,
      who: "bruno@ejemplo.com",
      edit: { who: "Ana Inventada", when: "Hoy, 13:30", original: { kind: "error", message: first.message } },
    });
  });

  it("RF-EM-06: back to what it said, there is no original to see", async () => {
    const { bruno } = await twoPeople();
    const once = await edit(bruno, await bruno.send(), { kind: "idea" });
    expect(once.edit?.original).toEqual({ kind: "error", message: first.message });
    expect((await edit(bruno, once, {})).edit).toMatchObject({ original: null });
  });

  it("RF-EM-06: captures are added and taken out, each in its place", async () => {
    const { bruno } = await twoPeople();
    const [one, two] = [await bruno.upload(), await bruno.upload()];
    const sent = await bruno.send({ shots: [{ name: "Vender", file: one }] });
    const shots = [
      { name: "Vender", file: one },
      { name: "Imagen 1", file: two },
    ];
    const both = await edit(bruno, sent, { shots });
    expect(both.shots.map(({ name, url }) => [name, url])).toEqual([
      ["Vender", `/api/files/${one}`],
      ["Imagen 1", `/api/files/${two}`],
    ]);
    expect(both).toMatchObject({ version: 1, edit: { original: null } });
    expect((await edit(bruno, both, { shots: shots.slice(1) })).shots).toHaveLength(1);
  });

  it("RF-EM-06: saved without a change, it does not say it was edited", async () => {
    const { bruno } = await twoPeople();
    expect(await edit(bruno, await bruno.send(), {})).toMatchObject({ version: 0, edit: null });
  });

  it("RF-EM-06: over an edit of somebody else it is refused, and theirs stays", async () => {
    const { reviewer, bruno } = await twoPeople();
    const sent = await bruno.send();
    await edit(reviewer, sent, { message: "Lo de Ana" });
    const late = await bruno.post("edit", {
      reportId: sent.id,
      version: 0,
      ...first,
      message: "Lo de Bruno",
    });
    expect(await codeOf(late)).toEqual([409, "report_changed"]);
    expect(await bruno.list()).toMatchObject([{ message: "Lo de Ana", version: 1 }]);
  });

  it("RF-EM-06, RF-EM-03: the state stays as it was", async () => {
    const { reviewer, bruno } = await twoPeople();
    const sent = await bruno.send();
    await reviewer.post("state", { reportId: sent.id, state: "done" });
    expect(await edit(bruno, sent, { message: "Otra cosa" })).toMatchObject({ state: "done" });
  });

  it("RF-AU-05, RF-AU-14: leaves its entry without what it says, also when only the captures changed", async () => {
    const { app, bruno } = await twoPeople();
    const once = await edit(bruno, await bruno.send(), {
      kind: "idea",
      message: "Lo dijo Cliente Inventado",
    });
    const file = await bruno.upload();
    await edit(bruno, once, {
      ...{ kind: "idea", message: "Lo dijo Cliente Inventado" },
      shots: [{ name: "Imagen 1", file }],
    });
    const entries = (await entriesOf(app.db)).slice(1);
    expect(entries).toMatchObject([
      {
        type: "feedback.edited",
        targets: [{ kind: "feedback", id: once.id }],
        changes: expect.arrayContaining([
          expect.objectContaining({
            table: "feedback_report",
            fields: { kind: ["error", "idea"], message: { changed: true } },
          }),
        ]),
      },
      {
        type: "feedback.edited",
        changes: [{ table: "feedback_edit", fields: { version: [1, 2] } }],
      },
    ]);
    expect(JSON.stringify(entries)).not.toContain("Inventado");
  });
});
